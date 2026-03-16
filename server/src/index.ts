import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand, ListObjectVersionsCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import cron from 'node-cron';

// Carrega .env do diretório server/ (funciona rodando de server/ ou da raiz do projeto)
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Initialize Supabase Client
const supabase = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
);

// Middleware CORS: localhost + IP da rede (ex.: 192.168.x.x:3001) para acesso pelo celular/outro PC
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:3002',
];
app.use(cors({
    origin: (origin, cb) => {
        if (!origin) return cb(null, true); // same-origin ou ferramentas
        if (allowedOrigins.includes(origin)) return cb(null, true);
        // Permite IPs da rede local (ex.: http://192.168.86.27:3001)
        if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?\/?$/.test(origin)) return cb(null, true);
        cb(null, true); // em dev aceita qualquer; em produção convém restringir
    },
    methods: ['GET', 'POST', 'DELETE', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

const rawEndpoint = (process.env.B2_ENDPOINT || '').trim().replace(/\/$/, '');
const endpoint = rawEndpoint.startsWith('http') ? rawEndpoint : `https://${rawEndpoint}`;

// S3 Client Configuration for Backblaze B2
console.log(`[B2 Config] Using endpoint: ${endpoint}`);
console.log(`[B2 Config] Using region: ${process.env.B2_REGION || 'us-east-005'}`);

const s3Client = new S3Client({
    endpoint: endpoint,
    region: process.env.B2_REGION || 'us-east-005',
    credentials: {
        accessKeyId: process.env.B2_KEY_ID as string,
        secretAccessKey: process.env.B2_APPLICATION_KEY as string,
    },
    // Path-style is much more reliable for CORS in B2's S3 API
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED"
});

// Validation Schema
const UploadUrlSchema = z.object({
    fileName: z.string().min(1),
    contentType: z.string().min(1),
    size: z.number().max(200 * 1024 * 1024), // 200MB limit
    userId: z.string().optional(),
    category: z.string().optional(),
    /** Path completo no B2 (ex: Tarefas/task-abc123-titulo/1234567890-foto.png). Quando enviado, é usado como key. */
    customPath: z.string().min(1).optional(),
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Endpoint to list files (Proxy for Supabase with Signed URLs included). ?workspace_id=uuid filtra por workspace.
app.get('/api/files', async (req, res) => {
    try {
        const workspaceId = req.query.workspace_id as string | undefined;
        const { data: files, error } = await supabase
            .from('drive_files')
            .select('*')
            .or('is_latest.eq.true,approval_status.eq.approved')
            .order('created_at', { ascending: false });

        if (error) {
            // Se falhar por coluna workspace_id (RLS/schema), tenta sem filtro
            if (error.message?.includes('workspace_id') || (error as any).code === '42703') {
                const fallback = await supabase
                    .from('drive_files')
                    .select('*')
                    .or('is_latest.eq.true,approval_status.eq.approved')
                    .order('created_at', { ascending: false });
                if (fallback.error) throw fallback.error;
                const list = workspaceId && fallback.data
                    ? fallback.data.filter((f: any) => !f.workspace_id || f.workspace_id === workspaceId)
                    : (fallback.data || []);
                return await buildFilesResponse(res, list);
            }
            throw error;
        }

        const list = workspaceId && files
            ? files.filter((f: any) => !f.workspace_id || f.workspace_id === workspaceId)
            : (files || []);
        await buildFilesResponse(res, list);
    } catch (error) {
        console.error('Error fetching files:', error);
        res.status(500).json({ error: 'Failed to fetch files' });
    }
});

async function buildFilesResponse(res: express.Response, files: any[]) {
    console.log('--- Drive Scan ---');
    files?.forEach((f: any) => {
        console.log(`- File: ${f.name} | Ver: ${f.version_number} | Cat: ${f.category} | Latest: ${f.is_latest} | Status: ${f.approval_status}`);
    });
    console.log(`Total: ${files?.length || 0} files found.`);
    const filesWithUrls = await Promise.all((files || []).map(async (file: any) => {
        if (file.storage_path) {
            const command = new GetObjectCommand({
                Bucket: process.env.B2_BUCKET,
                Key: file.storage_path,
            });
            const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
            return { ...file, url: signedUrl, thumbnail: file.type === 'image' ? signedUrl : file.thumbnail };
        }
        return file;
    }));
    res.json(filesWithUrls);
}

// Endpoint to fetch history with signed URLs
app.get('/api/files/history', async (req, res) => {
    try {
        const { parentId } = req.query;
        if (!parentId) return res.status(400).json({ error: 'Parent ID required' });

        const { data: files, error } = await supabase
            .from('drive_files')
            .select('*')
            .or(`id.eq.${parentId},parent_id.eq.${parentId}`)
            .order('version_number', { ascending: false });

        if (error) throw error;

        const filesWithUrls = await Promise.all((files || []).map(async (file) => {
            if (file.storage_path) {
                const command = new GetObjectCommand({
                    Bucket: process.env.B2_BUCKET,
                    Key: file.storage_path,
                });
                const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
                return { ...file, url: signedUrl, thumbnail: file.type === 'image' ? signedUrl : file.thumbnail };
            }
            return file;
        }));

        res.json(filesWithUrls);
    } catch (error) {
        console.error('Error fetching history with signed URLs:', error);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

// Endpoint to generate Signed URL for Upload
app.post('/api/upload-url', async (req, res) => {
    try {
        const validatedData = UploadUrlSchema.parse(req.body);
        const { fileName, contentType, userId, category, customPath } = validatedData;

        // Anexos de tarefas (customPath): limite 10MB e tipos de imagem/PDF etc.
        const TASK_ATTACHMENT_MAX = 10 * 1024 * 1024; // 10MB
        if (customPath && validatedData.size > TASK_ATTACHMENT_MAX) {
            return res.status(400).json({
                error: 'Arquivo muito grande',
                message: `Anexos de tarefas: máximo ${TASK_ATTACHMENT_MAX / 1024 / 1024}MB`,
            });
        }

        // Se customPath foi enviado (ex: anexos de tarefas), usa como key no B2: Tarefas/task-xxx/arquivo
        const key = customPath
            ? customPath.replace(/\/+/g, '/').replace(/^\//, '')
            : (() => {
                const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
                const timestamp = Date.now();
                const version = req.body.version ? `-v${req.body.version}` : '';
                const pathPrefix = category ? `${category.replace(/\s+/g, '_')}/` : 'uploads/';
                const userPrefix = userId ? `${userId}/` : '';
                return `${pathPrefix}${userPrefix}${timestamp}${version}-${cleanFileName}`;
            })();

        // Usar o content-type real do arquivo para a assinatura
        const realContentType = contentType || 'application/octet-stream';

        const command = new PutObjectCommand({
            Bucket: process.env.B2_BUCKET,
            Key: key,
            ContentType: realContentType,
        });

        const signedUrl = await getSignedUrl(s3Client, command, {
            expiresIn: 300,
        });

        console.log(`[SignedURL] Key: ${key} | Type: ${realContentType}`);

        // Construct correct Public URL for Path-style
        const bucket = process.env.B2_BUCKET || '';
        const publicUrl = `${endpoint}/${bucket}/${key}`;

        res.json({
            signedUrl,
            key,
            publicUrl,
            contentType: realContentType, // Retorna para o frontend usar no PUT
        });
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation failed', details: error.flatten() });
        }

        console.error('CRITICAL ERROR generating signed URL:', error?.message);
        res.status(500).json({
            error: 'Failed to generate upload URL',
            message: error?.message || 'Unknown error'
        });
    }
});

// Endpoint to generate a signed GET URL for downloading/viewing private files
app.get('/api/signed-url', async (req, res) => {
    try {
        const key = req.query.key as string;
        if (!key) return res.status(400).json({ error: 'Storage key is required' });

        const command = new GetObjectCommand({
            Bucket: process.env.B2_BUCKET,
            Key: key,
        });

        // Generate signed URL for GET (download/preview)
        // expiresIn is in seconds (3600 = 1 hour)
        const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

        console.log(`[SignedGET] Generated for key: ${key}`);
        res.json({ url });
    } catch (error) {
        console.error('Error generating signed GET URL:', error);
        res.status(500).json({ error: 'Failed to generate signed URL' });
    }
});

/**
 * Helper to permanently delete a file and all its versions from B2 
 * (instead of just adding a delete marker)
 */
async function permanentlyDeleteFromB2(key: string) {
    try {
        console.log(`[B2] Attempting permanent deletion of: ${key}`);

        // 1. List all versions of the object
        const listCommand = new ListObjectVersionsCommand({
            Bucket: process.env.B2_BUCKET,
            Prefix: key
        });

        const versions = await s3Client.send(listCommand);

        if (!versions.Versions && !versions.DeleteMarkers) {
            // Fallback for non-versioned buckets or if not found
            await s3Client.send(new DeleteObjectCommand({
                Bucket: process.env.B2_BUCKET,
                Key: key
            }));
            return;
        }

        const toDelete: { Key: string; VersionId: string }[] = [];

        if (versions.Versions) {
            versions.Versions.forEach(v => {
                if (v.Key === key && v.VersionId) {
                    toDelete.push({ Key: key, VersionId: v.VersionId });
                }
            });
        }

        if (versions.DeleteMarkers) {
            versions.DeleteMarkers.forEach(v => {
                if (v.Key === key && v.VersionId) {
                    toDelete.push({ Key: key, VersionId: v.VersionId });
                }
            });
        }

        if (toDelete.length > 0) {
            const deleteCommand = new DeleteObjectsCommand({
                Bucket: process.env.B2_BUCKET,
                Delete: { Objects: toDelete }
            });
            await s3Client.send(deleteCommand);
            console.log(`[B2] Successfully removed ${toDelete.length} versions of ${key}`);
        } else {
            // Last resort
            await s3Client.send(new DeleteObjectCommand({
                Bucket: process.env.B2_BUCKET,
                Key: key
            }));
        }
    } catch (error) {
        console.error(`[B2] Error in permanent deletion of ${key}:`, error);
        // Fallback to simple delete
        await s3Client.send(new DeleteObjectCommand({
            Bucket: process.env.B2_BUCKET,
            Key: key
        })).catch(() => { });
    }
}

/**
 * Handle File Deletion 
 */
app.delete('/api/delete-file', async (req, res) => {
    try {
        const { key, fileId, deleteAll, fileGroupId } = req.body;

        if (deleteAll && fileGroupId) {
            console.log(`[Delete] Deleting ALL versions for group: ${fileGroupId}`);

            // 1. Fetch all versions of this group
            const { data: versions, error: fetchError } = await supabase
                .from('drive_files')
                .select('id, storage_path')
                .or(`id.eq.${fileGroupId},parent_id.eq.${fileGroupId}`);

            if (fetchError) throw fetchError;

            if (versions && versions.length > 0) {
                // 2. Delete each from B2
                for (const v of versions) {
                    if (v.storage_path) {
                        await permanentlyDeleteFromB2(v.storage_path);
                    }
                }

                // 3. Delete from Supabase
                const ids = versions.map(v => v.id);
                const { error: deleteError } = await supabase
                    .from('drive_files')
                    .delete()
                    .in('id', ids);

                if (deleteError) throw deleteError;
                console.log(`[Delete] Supabase records removed for group: ${fileGroupId}`);
            }

            return res.json({ message: 'All versions deleted successfully' });
        }

        // Single file deletion (fallback or manual)
        if (!key) return res.status(400).json({ error: 'Key is required' });

        await permanentlyDeleteFromB2(key);

        if (fileId) {
            await supabase.from('drive_files').delete().eq('id', fileId);
        }

        console.log(`[Delete] Single file deleted: ${key}`);
        res.json({ message: 'File deleted successfully' });
    } catch (error) {
        console.error('Error in deletion process:', error);
        res.status(500).json({ error: 'Failed to delete file(s)' });
    }
});

/**
 * CLEANUP JOB LOGIC
 * selects files where status == rejected AND scheduled_deletion_date <= now()
 * Double checks to NEVER delete anything marked as is_latest: true
 */
async function runCleanupJob() {
    try {
        console.log('[Cleanup] Starting specialized cleanup job...');
        const now = new Date().toISOString();

        // 1. Find expired REJECTED files
        const { data: expiredFiles, error: fetchError } = await supabase
            .from('drive_files')
            .select('id, storage_path, name, is_latest, approval_status')
            .eq('approval_status', 'rejected') // Only rejected
            .lte('scheduled_deletion_date', now);

        if (fetchError) throw fetchError;

        if (!expiredFiles || expiredFiles.length === 0) {
            console.log('[Cleanup] No rejected and expired files found.');
            return;
        }

        // 2. Filter with JavaScript for absolute safety
        const safeToDelete = (expiredFiles || []).filter(f =>
            f.approval_status === 'rejected' &&
            f.is_latest !== true &&
            f.approval_status !== 'approved'
        );

        if (safeToDelete.length === 0) {
            console.log('[Cleanup] Found records, but all were protected (Approved/Latest).');
            return;
        }

        console.log(`[Cleanup] Found ${safeToDelete.length} expired versions to clean up.`);

        for (const file of safeToDelete) {
            if (file.storage_path) {
                try {
                    console.log(`[Cleanup] Permanently removing: ${file.name} (ID: ${file.id}) Status: ${file.approval_status}`);

                    // Delete from B2
                    await permanentlyDeleteFromB2(file.storage_path);

                    // Delete from Supabase
                    const { error: delError } = await supabase.from('drive_files').delete().eq('id', file.id);
                    if (delError) throw delError;

                    console.log(`[Cleanup] Success: Removed from B2 and DB.`);
                } catch (e) {
                    console.error(`[Cleanup] FAILED to remove ${file.storage_path}:`, e);
                }
            }
        }
        console.log('[Cleanup] Job completed.');
    } catch (error) {
        console.error('[Cleanup] CRITICAL Error in cleanup job:', error);
    }
}

// Schedule job to run once every minute for TESTING (Original: '0 3 * * *')
cron.schedule('* * * * *', () => {
    runCleanupJob();
});

// Manual trigger for cleanup (testing/admin)
app.post('/api/cleanup', async (req, res) => {
    await runCleanupJob();
    res.json({ message: 'Cleanup job started' });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
