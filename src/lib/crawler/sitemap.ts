export interface DiscoveredUrl {
  url: string;
  lastmod?: string;
}

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

/**
 * Normalizes a URL and verifies it belongs to the target domain.
 * Filters out static media, query trackers, and JS template placeholders.
 */
export function normalizeTargetUrl(rawUrl: string, baseUrl: string, targetDomain: string): string | null {
  try {
    const rootDomain = targetDomain.replace(/^www\./i, '').toLowerCase().trim();
    const resolved = new URL(rawUrl, baseUrl);
    const linkHost = resolved.hostname.replace(/^www\./i, '').toLowerCase();

    // Must match domain or its subdomains
    if (linkHost !== rootDomain && !linkHost.endsWith(`.${rootDomain}`)) {
      return null;
    }

    // Skip JS template placeholders like ${el.card_title} or %24%7B
    const fullHref = resolved.href;
    if (fullHref.includes('${') || fullHref.includes('%24%7B') || fullHref.includes('%24%7b')) {
      return null;
    }

    // Strip hash and tracking params
    resolved.hash = '';
    const searchParams = new URLSearchParams(resolved.search);
    for (const key of Array.from(searchParams.keys())) {
      if (
        key.startsWith('utm_') ||
        ['fbclid', 'gclid', 'ref', 'source', 'mc_cid', 'mc_eid'].includes(key.toLowerCase())
      ) {
        searchParams.delete(key);
      }
    }
    resolved.search = searchParams.toString();

    // Check file extensions
    const path = resolved.pathname.toLowerCase();
    if (/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|mp3|css|js|xml|json|ico|woff|woff2|ttf|eot)$/i.test(path)) {
      return null;
    }

    // Skip internal administrative, feed, and api paths
    if (
      path.includes('/wp-admin') ||
      path.includes('/wp-json') ||
      path.includes('/wp-includes') ||
      path.includes('/feed') ||
      path.includes('/cgi-bin') ||
      path.includes('/xmlrpc.php')
    ) {
      return null;
    }

    // Normalize protocol to https and remove trailing slash (except root)
    resolved.protocol = 'https:';
    let clean = resolved.origin + (resolved.pathname === '/' ? '' : resolved.pathname.replace(/\/$/, ''));
    if (resolved.search) {
      clean += '?' + resolved.search;
    }

    return clean;
  } catch {
    return null;
  }
}

/**
 * Discovers URLs using a robust Hybrid Engine:
 * 1. Checks robots.txt for custom Sitemap directives.
 * 2. Checks standard XML sitemaps and recursive sitemap indexes.
 * 3. FALLBACK SPIDER: If sitemaps return < 3 URLs (or don't exist),
 *    it crawls the homepage and spiders internal HTML links recursively.
 */
export async function discoverUrlsFromSitemaps(domain: string, maxUrls: number = 80): Promise<string[]> {
  const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim().toLowerCase();
  const baseUrl = `https://${cleanDomain}`;

  const foundUrls = new Set<string>();
  const visitedSitemaps = new Set<string>();

  // 1. Check robots.txt for declared sitemaps
  const candidateSitemaps = [
    `${baseUrl}/sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/wp-sitemap.xml`,
    `${baseUrl}/post-sitemap.xml`,
    `${baseUrl}/page-sitemap.xml`,
    `${baseUrl}/category-sitemap.xml`,
    `${baseUrl}/sitemap/sitemap.xml`,
    `${baseUrl}/sitemap-index.xml`,
  ];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const robotsRes = await fetch(`${baseUrl}/robots.txt`, {
      headers: BROWSER_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (robotsRes.ok) {
      const robotsTxt = await robotsRes.text();
      const sitemapDirectives = [...robotsTxt.matchAll(/Sitemap:\s*(https?:\/\/[^\s]+)/gi)];
      for (const m of sitemapDirectives) {
        const declaredUrl = m[1].trim();
        if (!candidateSitemaps.includes(declaredUrl)) {
          candidateSitemaps.unshift(declaredUrl);
        }
      }
    }
  } catch {
    // Ignore robots.txt errors
  }

  // 2. Crawl Sitemaps
  for (const sitemapUrl of candidateSitemaps) {
    if (foundUrls.size >= maxUrls) break;
    await crawlSitemap(sitemapUrl, foundUrls, visitedSitemaps, maxUrls, cleanDomain);
  }

  console.log(`[Discovery] Sitemap phase found ${foundUrls.size} URLs for ${cleanDomain}`);

  // 3. Fallback Spider: If site has NO sitemaps or only 1 URL (e.g. homepage only)
  // Recursively extract all internal <a href="..."> links from HTML
  if (foundUrls.size < 3) {
    console.log(`[Discovery] Low sitemap yield (< 3 URLs). Initiating recursive HTML spider for ${cleanDomain}...`);
    const queue = [baseUrl];
    const visitedPages = new Set<string>();

    while (queue.length > 0 && foundUrls.size < maxUrls) {
      const currentUrl = queue.shift();
      if (!currentUrl || visitedPages.has(currentUrl)) continue;
      visitedPages.add(currentUrl);
      foundUrls.add(currentUrl);

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);

        const res = await fetch(currentUrl, {
          headers: BROWSER_HEADERS,
          signal: controller.signal,
          redirect: 'follow',
        });
        clearTimeout(timeout);

        if (!res.ok) continue;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('text/html')) continue;

        const html = await res.text();
        const linkMatches = [...html.matchAll(/<a\s+(?:[^>]*?\s+)?href=["']([^"']*)["']/gi)];

        for (const match of linkMatches) {
          if (foundUrls.size >= maxUrls) break;
          const rawHref = match[1].trim();
          if (
            !rawHref ||
            rawHref.startsWith('#') ||
            rawHref.startsWith('mailto:') ||
            rawHref.startsWith('tel:') ||
            rawHref.startsWith('javascript:')
          ) {
            continue;
          }

          const normalized = normalizeTargetUrl(rawHref, currentUrl, cleanDomain);
          if (normalized && !visitedPages.has(normalized)) {
            foundUrls.add(normalized);
            if (queue.length < maxUrls && !queue.includes(normalized)) {
              queue.push(normalized);
            }
          }
        }
      } catch {
        // Continue spidering remaining queue
      }
    }
  }

  // Always include homepage
  foundUrls.add(baseUrl);

  // Prioritize URLs: homepage first, then short pillar paths, then deeper articles
  const prioritized = Array.from(foundUrls).sort((a, b) => {
    if (a === baseUrl) return -1;
    if (b === baseUrl) return 1;
    const aDepth = (a.split('/').length - 3);
    const bDepth = (b.split('/').length - 3);
    return aDepth - bDepth;
  });

  return prioritized.slice(0, maxUrls);
}

async function crawlSitemap(
  sitemapUrl: string,
  foundUrls: Set<string>,
  visitedSitemaps: Set<string>,
  maxUrls: number,
  cleanDomain: string
): Promise<void> {
  if (visitedSitemaps.has(sitemapUrl) || foundUrls.size >= maxUrls) {
    return;
  }
  visitedSitemaps.add(sitemapUrl);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(sitemapUrl, {
      signal: controller.signal,
      headers: BROWSER_HEADERS,
    });

    clearTimeout(timeout);

    if (!res.ok) return;

    const xml = await res.text();

    // Check if this is a sitemap index (contains other child sitemaps)
    const childSitemapMatches = [...xml.matchAll(/<sitemap>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/gi)];

    if (childSitemapMatches.length > 0) {
      for (const match of childSitemapMatches) {
        if (foundUrls.size >= maxUrls) break;
        const childUrl = match[1].trim();
        // Skip author or tag sitemaps to focus on main content nodes
        if (childUrl.includes('author-') || childUrl.includes('tag-')) continue;
        await crawlSitemap(childUrl, foundUrls, visitedSitemaps, maxUrls, cleanDomain);
      }
      return;
    }

    // Standard urlset sitemap: extract <loc> URLs
    const urlMatches = [...xml.matchAll(/<url>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/url>/gi)];

    for (const match of urlMatches) {
      if (foundUrls.size >= maxUrls) break;
      const rawLoc = match[1].trim();
      const normalized = normalizeTargetUrl(rawLoc, sitemapUrl, cleanDomain);
      if (normalized) {
        foundUrls.add(normalized);
      }
    }
  } catch (err) {
    console.warn(`[Discovery] Failed to fetch sitemap ${sitemapUrl}:`, err);
  }
}
