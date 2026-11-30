export interface ParsedPageData {
  url: string;
  canonical_url?: string;
  title?: string;
  meta_description?: string;
  h1?: string;
  h2_headings: string[];
  h3_headings: string[];
  word_count: number;
  is_indexed: boolean;
  content_snippet?: string;
  internal_links: {
    target_url: string;
    anchor_text: string;
  }[];
}

export function parseHtml(html: string, pageUrl: string, baseDomain: string): ParsedPageData {
  // Normalize baseDomain to avoid www mismatches
  const rootHost = baseDomain.replace(/^www\./i, '').toLowerCase();

  // 1. Extract Title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? cleanText(titleMatch[1]) : undefined;

  // 2. Extract Meta Description
  const metaDescMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["']/i);
  const meta_description = metaDescMatch ? cleanText(metaDescMatch[1]) : undefined;

  // 3. Extract Canonical URL
  const canonicalMatch =
    html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([\s\S]*?)["']/i) ||
    html.match(/<link[^>]*href=["']([\s\S]*?)["'][^>]*rel=["']canonical["']/i);
  const canonical_url = canonicalMatch ? canonicalMatch[1].trim() : undefined;

  // 4. Indexability Check (meta robots)
  const robotsMatch = html.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([\s\S]*?)["']/i);
  const is_indexed = robotsMatch ? !robotsMatch[1].toLowerCase().includes('noindex') : true;

  // 5. Extract H1 Headings
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? cleanText(h1Match[1]) : undefined;

  // 6. Extract H2 Headings
  const h2Matches = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)];
  const h2_headings = h2Matches.map((m) => cleanText(m[1])).filter((h) => h.length > 0);

  // 7. Extract H3 Headings
  const h3Matches = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/gi)];
  const h3_headings = h3Matches.map((m) => cleanText(m[1])).filter((h) => h.length > 0);

  // 8. Extract Internal Links
  const internal_links: { target_url: string; anchor_text: string }[] = [];
  const linkMatches = [...html.matchAll(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];

  for (const match of linkMatches) {
    const rawHref = match[1].trim();
    const rawAnchor = cleanText(match[2]);

    if (
      !rawHref ||
      rawHref.startsWith('#') ||
      rawHref.startsWith('javascript:') ||
      rawHref.startsWith('mailto:') ||
      rawHref.startsWith('tel:') ||
      rawHref.includes('${') ||
      rawHref.includes('%24%7B') ||
      rawHref.includes('%24%7b')
    ) {
      continue;
    }

    try {
      const resolvedUrl = new URL(rawHref, pageUrl);
      const linkHost = resolvedUrl.hostname.replace(/^www\./i, '').toLowerCase();

      // Check if internal link
      if (linkHost === rootHost || linkHost.endsWith(`.${rootHost}`)) {
        // Strip hash and tracking params
        resolvedUrl.hash = '';
        const searchParams = new URLSearchParams(resolvedUrl.search);
        for (const key of Array.from(searchParams.keys())) {
          if (
            key.startsWith('utm_') ||
            ['fbclid', 'gclid', 'ref', 'source'].includes(key.toLowerCase())
          ) {
            searchParams.delete(key);
          }
        }
        resolvedUrl.search = searchParams.toString();

        const path = resolvedUrl.pathname.toLowerCase();
        if (/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|css|js|xml|json|ico)$/i.test(path)) {
          continue;
        }

        const cleanTarget =
          resolvedUrl.origin +
          (resolvedUrl.pathname === '/' ? '' : resolvedUrl.pathname.replace(/\/$/, '')) +
          (resolvedUrl.search ? '?' + resolvedUrl.search : '');

        internal_links.push({
          target_url: cleanTarget,
          anchor_text: rawAnchor.slice(0, 150),
        });
      }
    } catch {
      // Invalid URL skipped
    }
  }

  // 9. Extract Clean Body Text & Word Count
  // Strip script, style, svg, header, footer, nav
  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ');

  const textContent = cleanText(cleanedHtml);
  const words = textContent.split(/\s+/).filter((w) => w.length > 0);
  const word_count = words.length;
  const content_snippet = textContent.slice(0, 800);

  return {
    url: pageUrl.replace(/\/$/, ''),
    canonical_url,
    title,
    meta_description,
    h1,
    h2_headings: h2_headings.slice(0, 30),
    h3_headings: h3_headings.slice(0, 50),
    word_count,
    is_indexed,
    content_snippet,
    internal_links,
  };
}

function cleanText(rawHtmlOrText: string): string {
  return rawHtmlOrText
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
