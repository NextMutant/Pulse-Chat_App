const http = require('http');
const https = require('https');
const { URL } = require('url');

// Simple URL regex
const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;

/**
 * Extract the first URL from a text string
 */
function extractUrl(text) {
    if (!text) return null;
    const matches = text.match(URL_REGEX);
    return matches ? matches[0] : null;
}

/**
 * Fetch HTML content from a URL with timeout
 */
function fetchHtml(url, timeout = 5000) {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const client = parsedUrl.protocol === 'https:' ? https : http;

        const req = client.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; PulseChatBot/1.0)',
                'Accept': 'text/html',
            },
            timeout,
        }, (res) => {
            // Follow redirects
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return fetchHtml(res.headers.location, timeout).then(resolve).catch(reject);
            }

            if (res.statusCode !== 200) {
                return reject(new Error(`HTTP ${res.statusCode}`));
            }

            let html = '';
            res.setEncoding('utf8');
            res.on('data', chunk => {
                html += chunk;
                // Limit to 50KB to avoid memory issues
                if (html.length > 50000) {
                    res.destroy();
                    resolve(html);
                }
            });
            res.on('end', () => resolve(html));
            res.on('error', reject);
        });

        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
        req.on('error', reject);
    });
}

/**
 * Parse meta tags from HTML
 */
function parseMeta(html) {
    const getMeta = (property) => {
        // Try og: tags first
        const ogMatch = html.match(new RegExp(`<meta[^>]*property=["']og:${property}["'][^>]*content=["']([^"']*)["']`, 'i'))
            || html.match(new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:${property}["']`, 'i'));
        if (ogMatch) return ogMatch[1];

        // Try name-based meta
        const nameMatch = html.match(new RegExp(`<meta[^>]*name=["']${property}["'][^>]*content=["']([^"']*)["']`, 'i'))
            || html.match(new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${property}["']`, 'i'));
        if (nameMatch) return nameMatch[1];

        return null;
    };

    // Get title
    let title = getMeta('title');
    if (!title) {
        const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
        title = titleMatch ? titleMatch[1].trim() : null;
    }

    const description = getMeta('description');
    const image = getMeta('image');

    return { title, description, image };
}

/**
 * Generate link preview metadata for a URL
 */
async function getLinkPreview(url) {
    try {
        const parsedUrl = new URL(url);
        const domain = parsedUrl.hostname.replace('www.', '');

        const html = await fetchHtml(url);
        const meta = parseMeta(html);

        // Must have at least a title
        if (!meta.title) return null;

        // Resolve relative image URLs
        let image = meta.image;
        if (image && !image.startsWith('http')) {
            image = new URL(image, url).href;
        }

        return {
            url,
            title: meta.title.substring(0, 200),
            description: meta.description ? meta.description.substring(0, 300) : null,
            image: image || null,
            domain,
        };
    } catch (err) {
        console.error('Link preview error:', err.message);
        return null;
    }
}

module.exports = { extractUrl, getLinkPreview };
