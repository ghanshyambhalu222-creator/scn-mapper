export interface DiscoveredUrl {
  url: string;
  lastmod?: string;
}

/**
 * Discovers URLs from a domain by checking standard XML sitemaps:
 * - /sitemap.xml
 * - /sitemap_index.xml
 * - /wp-sitemap.xml
 * Handles recursive sitemap indexes (e.g. Yoast SEO, RankMath)
 */
export async function discoverUrlsFromSitemaps(domain: string, maxUrls: number = 600): Promise<string[]> {
  const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
  const protocol = 'https://';
  const baseUrl = `${protocol}${cleanDomain}`;

  const candidates = [
    `${baseUrl}/sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/wp-sitemap.xml`,
    `${baseUrl}/post-sitemap.xml`,
  ];

  const foundUrls = new Set<string>();
  const visitedSitemaps = new Set<string>();

  for (const sitemapUrl of candidates) {
    if (foundUrls.size >= maxUrls) break;
    await crawlSitemap(sitemapUrl, foundUrls, visitedSitemaps, maxUrls);
  }

  // Always include homepage
  foundUrls.add(baseUrl);

  return Array.from(foundUrls);
}

async function crawlSitemap(
  sitemapUrl: string,
  foundUrls: Set<string>,
  visitedSitemaps: Set<string>,
  maxUrls: number
): Promise<void> {
  if (visitedSitemaps.has(sitemapUrl) || foundUrls.size >= maxUrls) {
    return;
  }
  visitedSitemaps.add(sitemapUrl);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(sitemapUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SCNMapperBot/1.0 (+https://scn-mapper.vercel.app)',
        Accept: 'application/xml, text/xml, */*',
      },
    });

    clearTimeout(timeout);

    if (!res.ok) return;

    const xml = await res.text();

    // Check if this is a sitemap index (contains other sitemaps)
    const childSitemapMatches = [...xml.matchAll(/<sitemap>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/gi)];

    if (childSitemapMatches.length > 0) {
      for (const match of childSitemapMatches) {
        if (foundUrls.size >= maxUrls) break;
        const childUrl = match[1].trim();
        // Skip author or tag sitemaps to focus on main content nodes
        if (childUrl.includes('author-') || childUrl.includes('tag-')) continue;
        await crawlSitemap(childUrl, foundUrls, visitedSitemaps, maxUrls);
      }
      return;
    }

    // Standard urlset sitemap: extract <loc> URLs
    const urlMatches = [...xml.matchAll(/<url>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/url>/gi)];

    for (const match of urlMatches) {
      if (foundUrls.size >= maxUrls) break;
      const rawUrl = match[1].trim().replace(/\/$/, '');
      if (isValidContentUrl(rawUrl)) {
        foundUrls.add(rawUrl);
      }
    }
  } catch (err) {
    console.warn(`Failed to fetch sitemap ${sitemapUrl}:`, err);
  }
}

function isValidContentUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.toLowerCase();

    // Skip media and non-HTML assets
    if (/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|css|js|xml)$/i.test(path)) {
      return false;
    }

    // Skip feed, wp-json, wp-admin, cgi-bin
    if (path.includes('/wp-admin') || path.includes('/feed') || path.includes('/wp-json')) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}
