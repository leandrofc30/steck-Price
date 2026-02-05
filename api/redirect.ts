import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export default async function handler(req: any, res: any) {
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

        if (!code) {
            return res.status(400).json({ error: 'Short code is required' });
        }

        // Buscar a URL no banco de dados
        const { data: shortUrl, error } = await supabase
            .from('short_urls')
            .select('*')
            .eq('short_code', code)
            .eq('is_active', true)
            .single();

        if (error || !shortUrl) {
            return res.status(404).json({ error: 'URL not found or inactive' });
        }

        // Verificar se a URL expirou
        if (shortUrl.expires_at && new Date(shortUrl.expires_at) < new Date()) {
            return res.status(410).json({ error: 'URL has expired' });
        }

        // Incrementar contador de cliques de forma assíncrona
        supabase.rpc('increment_url_clicks', { url_code: code }).then();

        // Redirecionar para a URL original
        return res.redirect(302, shortUrl.original_url);
    } catch (error) {
        console.error('Error redirecting short URL:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
