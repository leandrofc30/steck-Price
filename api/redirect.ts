import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    // Habilitar CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { code } = req.query;

        if (!code || typeof code !== 'string') {
            return res.status(400).json({ error: 'Short code is required' });
        }

        // Obter variáveis de ambiente
        const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
            console.error('Missing Supabase credentials');
            return res.status(500).json({ error: 'Server configuration error' });
        }

        // Criar cliente Supabase
        const supabase = createClient(supabaseUrl, supabaseKey);

        // Buscar a URL no banco de dados
        const { data: shortUrl, error } = await supabase
            .from('short_urls')
            .select('*')
            .eq('short_code', code)
            .eq('is_active', true)
            .maybeSingle();

        if (error) {
            console.error('Database error:', error);
            return res.status(500).json({ error: 'Database error', details: error.message });
        }

        if (!shortUrl) {
            return res.status(404).json({ error: 'URL not found or inactive' });
        }

        // Verificar se a URL expirou
        if (shortUrl.expires_at && new Date(shortUrl.expires_at) < new Date()) {
            return res.status(410).json({ error: 'URL has expired' });
        }

        // Incrementar contador de cliques de forma assíncrona (não bloqueia o redirect)
        supabase.rpc('increment_url_clicks', { url_code: code });

        // Redirecionar para a URL original
        return res.redirect(302, shortUrl.original_url);
    } catch (error: any) {
        console.error('Error redirecting short URL:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
}
