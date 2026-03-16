import { S3Client, PutBucketCorsCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
import path from 'path';

// Carrega variáveis de ambiente
dotenv.config({ path: path.resolve(__dirname, '../../server/.env') });

const BUCKET = process.env.B2_BUCKET || '';
const ENDPOINT = process.env.B2_ENDPOINT || '';
const REGION = process.env.B2_REGION || 'us-east-005';
const KEY_ID = process.env.B2_KEY_ID || '';
const APP_KEY = process.env.B2_APPLICATION_KEY || '';

if (!BUCKET || !KEY_ID || !APP_KEY) {
    console.error('ERRO: Variáveis de ambiente incompletas (B2_BUCKET, B2_KEY_ID, B2_APPLICATION_KEY). Verifique server/.env');
    process.exit(1);
}

const cleanEndpoint = ENDPOINT.replace(/^https?:\/\//, '');
const endpointUrl = `https://${cleanEndpoint}`;

const s3Client = new S3Client({
    endpoint: endpointUrl,
    region: REGION,
    credentials: {
        accessKeyId: KEY_ID,
        secretAccessKey: APP_KEY,
    },
    forcePathStyle: true,
});

const corsRules = [
    {
        AllowedHeaders: ['*'],
        AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
        AllowedOrigins: ['*'], // Em produção, restrinja para seu domínio (ex: https://meusite.com)
        ExposeHeaders: ['ETag', 'Content-Type', 'Content-Length'],
        MaxAgeSeconds: 3600,
    },
];

async function applyCors() {
    console.log(`Aplicando CORS no bucket: ${BUCKET}...`);
    try {
        const command = new PutBucketCorsCommand({
            Bucket: BUCKET,
            CORSConfiguration: {
                CORSRules: corsRules,
            },
        });

        await s3Client.send(command);
        console.log('✅ Configuração de CORS aplicada com sucesso!');
        console.log('Agora o navegador deve conseguir fazer upload e listar arquivos.');
    } catch (error) {
        console.error('❌ Erro ao aplicar CORS:', error);
    }
}

applyCors();
