import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { load } from "cheerio"
import cors from "cors"

console.log("Hello from Market Scraper Engine!")

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    // Handle CORS preflight request
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { sku, action, pattern, identifier, url: directUrl } = await req.json()

        // --- MODE 1: CONFIGURATION TEST (Single URL Test) ---
        if (action === 'test_connection' || directUrl) {
            const urlToTest = directUrl || pattern.replace('{query}', 'SDD62C10') // Default test SKU if none provided
            console.log(`[Test Mode] Testing URL: ${urlToTest}`)

            const result = await scrapeUrl(urlToTest, identifier)

            return new Response(JSON.stringify(result), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            })
        }

        // --- MODE 2: PRODUCTION SCRAP (SKU Input) ---
        if (sku) {
            console.log(`[Prod Mode] Scraping for SKU: ${sku}`)

            // Define Scrape Targets
            // In a real scenario, these could be fetched from the database 'scraping_configs'
            const targets = [
                {
                    id: 'santil',
                    url: `https://www.santil.com.br/busca?q=${sku}`,
                    selectors: ['.product-price', '.price', '.special-price', '[itemprop="price"]']
                },
                {
                    id: 'andra',
                    url: `https://www.andra.com.br/buscar?q=${sku}`,
                    selectors: ['.price', '.principal .price', '.sku-price']
                }
            ]

            const results: Record<string, any> = {}

            await Promise.all(targets.map(async (target) => {
                const data = await scrapeUrl(target.url, target.id)
                results[target.id] = {
                    price: data.price,
                    available: data.found,
                    url: target.url
                }
            }))

            return new Response(JSON.stringify(results), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            })
        }

        return new Response(
            JSON.stringify({ error: 'Invalid Parameters. Provide "sku" or "action: test_connection".' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }
})

// --- HELPER: Universal Scraper Function ---
async function scrapeUrl(url: string, siteName: string = 'unknown') {
    try {
        console.log(`Fetching ${url}...`)

        // 1. Fetch HTML with simulated headers to avoid simple bot blocks
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
            }
        })

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`)
        }

        const html = await response.text()
        const $ = load(html)

        let price = 0
        let found = false

        // 2. Strategy A: JSON-LD (Schema.org) - The most reliable method
        $('script[type="application/ld+json"]').each((_, el) => {
            try {
                const json = JSON.parse($(el).html() || '{}')
                // Check for Product type
                if (json['@type'] === 'Product' || json['@type'] === 'http://schema.org/Product') {
                    const offer = Array.isArray(json.offers) ? json.offers[0] : json.offers
                    if (offer && (offer.price || offer.lowPrice)) {
                        price = parseFloat(offer.price || offer.lowPrice)
                        found = true
                        console.log(`[${siteName}] Found price via JSON-LD: ${price}`)
                        return false // break loop
                    }
                }
            } catch (e) { /* ignore parse errors */ }
        })

        // 3. Strategy B: Meta Tags
        if (!found) {
            const metaPrice = $('meta[property="product:price:amount"]').attr('content') ||
                $('meta[property="og:price:amount"]').attr('content')
            if (metaPrice) {
                price = parseFloat(metaPrice)
                found = true
                console.log(`[${siteName}] Found price via Meta Tag: ${price}`)
            }
        }

        // 4. Strategy C: Common CSS Selectors (Fallback)
        if (!found) {
            // List of heuristic selectors sorted by likely precision
            const selectors = [
                '.product-info-price .price', // Magento/Adobe Commerce common
                '.special-price .price',
                '.regular-price .price',
                '.price-container .price',
                '[data-price]',
                '.skuBestPrice', // VTEX common
                '.price' // Generic
            ]

            for (const sel of selectors) {
                const text = $(sel).first().text().trim()
                const extracted = extractPrice(text)
                if (extracted > 0) {
                    price = extracted
                    found = true
                    console.log(`[${siteName}] Found price via Selector [${sel}]: ${price}`)
                    break
                }
            }
        }

        return { found, price, error: found ? null : 'Price not found in page structure.' }

    } catch (error) {
        console.error(`Error scraping ${url}:`, error)
        return { found: false, price: 0, error: error.message }
    }
}

// Logic to clean R$ string and parse float
function extractPrice(text: string): number {
    if (!text) return 0
    // Removes everything that is not a digit or comma
    // Example: "R$ 1.234,50" -> "1234,50" -> 1234.50
    const match = text.match(/[0-9]+(?:\.[0-9]{3})*(?:,[0-9]{2})?/)
    if (match) {
        // Standardize Brazilian format: remove dots, replace comma with dot
        // If format is 1,234.50 (US), this logic needs adjustment, but we assume BR sites
        const numStr = match[0].replace(/\./g, '').replace(',', '.')
        return parseFloat(numStr) || 0
    }
    return 0
}
