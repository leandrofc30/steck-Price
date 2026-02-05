import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as cheerio from 'cheerio';

// Helper to clean price strings
function extractPrice(text: string): number {
    if (!text) return 0;
    // Removes everything that is not a digit or comma
    // Example: "R$ 1.234,50" -> "1234,50" -> 1234.50
    const match = text.match(/[0-9]+(?:\.[0-9]{3})*(?:,[0-9]{2})?/);
    if (match) {
        const numStr = match[0].replace(/\./g, '').replace(',', '.');
        return parseFloat(numStr) || 0;
    }
    return 0;
}

// Universal Scraper Function
async function scrapeUrl(url: string, siteName: string = 'unknown') {
    try {
        console.log(`Fetching ${url}...`);

        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        let price = 0;
        let found = false;

        // 1. Strategy A: JSON-LD (Schema.org)
        $('script[type="application/ld+json"]').each((_, el) => {
            try {
                const jsonContent = $(el).html();
                if (!jsonContent) return;

                const json = JSON.parse(jsonContent);
                // Check for Product type
                if (json['@type'] === 'Product' || json['@type'] === 'http://schema.org/Product') {
                    const offer = Array.isArray(json.offers) ? json.offers[0] : json.offers;
                    if (offer && (offer.price || offer.lowPrice)) {
                        price = parseFloat(offer.price || offer.lowPrice);
                        found = true;
                        console.log(`[${siteName}] Found price via JSON-LD: ${price}`);
                        return false; // break loop
                    }
                }
            } catch (e) { /* ignore parse errors */ }
        });

        // 2. Strategy B: Meta Tags
        if (!found) {
            const metaPrice = $('meta[property="product:price:amount"]').attr('content') ||
                $('meta[property="og:price:amount"]').attr('content');
            if (metaPrice) {
                price = parseFloat(metaPrice);
                found = true;
                console.log(`[${siteName}] Found price via Meta Tag: ${price}`);
            }
        }

        // 3. Strategy C: List/Search Page (First Result)
        if (!found) {
            // Common containers for product cards in search results
            const listSelectors = [
                'li.product-item',                // Magento 2
                '.shelf-item',                    // VTEX
                '.product-card',                  // Generic Modern
                '.item-card',
                '.search-result-item',
                '.products-grid .item',
                '#gallery-layout .product-item'
            ];

            for (const listSel of listSelectors) {
                // Get the first item of the list
                const firstItem = $(listSel).first();
                if (firstItem.length > 0) {
                    // Try to find price INSIDE this item
                    const priceText = firstItem.find('[data-price], .price, .sales-price, .best-price, .special-price .price').first().text();
                    const extracted = extractPrice(priceText);
                    if (extracted > 0) {
                        price = extracted;
                        found = true;
                        console.log(`[${siteName}] Found price via List Item [${listSel}]: ${price}`);
                        break;
                    }
                }
            }
        }

        // 4. Strategy D: CSS Selectors (Fallback)
        if (!found) {
            const selectors = [
                '.product-info-price .price',
                '.special-price .price',
                '.regular-price .price',
                '.price-container .price',
                '[data-price]',
                '.skuBestPrice',
                '.price'
            ];

            for (const sel of selectors) {
                const text = $(sel).first().text().trim();
                const extracted = extractPrice(text);
                if (extracted > 0) {
                    price = extracted;
                    found = true;
                    console.log(`[${siteName}] Found price via Selector [${sel}]: ${price}`);
                    break;
                }
            }
        }

        return { found, price, error: found ? null : 'Price not found in page structure.' };

    } catch (error: any) {
        console.error(`Error scraping ${url}:`, error);
        return { found: false, price: 0, error: error.message };
    }
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    // CORS Configuration
    response.setHeader('Access-Control-Allow-Credentials', "true");
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    response.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (request.method === 'OPTIONS') {
        response.status(200).end();
        return;
    }

    try {
        const { sku, action, pattern, identifier, url: directUrl } = request.body || {};

        // --- MODE 1: CONFIGURATION TEST ---
        if (action === 'test_connection' || directUrl) {
            const urlToTest = directUrl || pattern.replace('{query}', 'SDD62C10');
            const result = await scrapeUrl(urlToTest, identifier);

            return response.status(200).json(result);
        }

        // --- MODE 2: PRODUCTION SCRAP (SKU Input) ---
        if (sku) {
            const targets = [
                {
                    id: 'santil',
                    url: `https://www.santil.com.br/busca?q=${sku}`
                },
                {
                    id: 'andra',
                    url: `https://www.andra.com.br/buscar?q=${sku}`
                }
            ];

            const results: Record<string, any> = {};

            await Promise.all(targets.map(async (target) => {
                const data = await scrapeUrl(target.url, target.id);
                results[target.id] = {
                    price: data.price,
                    available: data.found,
                    url: target.url
                };
            }));

            return response.status(200).json(results);
        }

        return response.status(400).json({ error: 'Invalid Parameters. Provide "sku" or "action: test_connection".' });

    } catch (error: any) {
        return response.status(500).json({ error: error.message });
    }
}
