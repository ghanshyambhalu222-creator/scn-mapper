import { supabaseAdmin } from '../supabase/admin';
import { discoverUrlsFromSitemaps } from './sitemap';
import { parseHtml, ParsedPageData } from './parser';
import { runContentAudit } from '../audit/analyzer';
import { generateSemanticClustersAndGaps } from '../ai/semantic-mapper';

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

// Maximum seconds allowed for the HTTP page crawling loop to guarantee completion before Vercel 60s timeout
const MAX_CRAWL_DURATION_MS = 25000;
const MAX_TARGET_PAGES = 80;

export async function runFullWebsiteAudit(projectId: string, domain: string) {
  const auditStartTime = Date.now();

  try {
    console.log(`[Crawler] Starting audit for project ${projectId} (${domain})`);

    // 1. Update project status to crawling
    await supabaseAdmin
      .from('projects')
      .update({
        status: 'crawling',
        crawl_started_at: new Date().toISOString(),
      })
      .eq('id', projectId);

    // 2. Discover URLs using Hybrid Engine (Sitemaps + HTML Spider fallback)
    const urls = await discoverUrlsFromSitemaps(domain, MAX_TARGET_PAGES);
    console.log(`[Crawler] Discovered ${urls.length} target URLs for ${domain}`);

    await supabaseAdmin
      .from('projects')
      .update({
        total_pages: urls.length,
      })
      .eq('id', projectId);

    // 3. Crawl pages with concurrency = 6, with incremental persistence
    const concurrency = 6;
    let totalCrawled = 0;

    for (let i = 0; i < urls.length; i += concurrency) {
      // Check time budget to prevent serverless execution timeout
      const elapsed = Date.now() - auditStartTime;
      if (elapsed > MAX_CRAWL_DURATION_MS && totalCrawled >= 5) {
        console.warn(`[Crawler] Reached time budget (${Math.round(elapsed / 1000)}s). Proceeding to audit with ${totalCrawled} pages.`);
        break;
      }

      const chunk = urls.slice(i, i + concurrency);
      const results = await Promise.all(
        chunk.map(async (url) => {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 6000);

            const res = await fetch(url, {
              signal: controller.signal,
              headers: BROWSER_HEADERS,
              redirect: 'follow',
            });

            clearTimeout(timeout);

            if (!res.ok) return null;
            const contentType = res.headers.get('content-type') || '';
            if (!contentType.includes('text/html')) return null;

            const html = await res.text();
            return parseHtml(html, url, domain);
          } catch {
            return null;
          }
        })
      );

      const validPages: ParsedPageData[] = results.filter((r): r is ParsedPageData => r !== null);

      if (validPages.length > 0) {
        totalCrawled += validPages.length;

        // INCREMENTAL PERSISTENCE: Save each chunk immediately to Supabase
        const pageRows = validPages.map((p) => ({
          project_id: projectId,
          url: p.url,
          canonical_url: p.canonical_url,
          title: p.title || 'Untitled Page',
          meta_description: p.meta_description,
          h1: p.h1,
          h2_headings: p.h2_headings,
          h3_headings: p.h3_headings,
          word_count: p.word_count,
          is_indexed: p.is_indexed,
          content_snippet: p.content_snippet,
          inbound_internal_links_count: 0,
          outbound_internal_links_count: p.internal_links.length,
        }));

        await supabaseAdmin.from('pages').upsert(pageRows, { onConflict: 'project_id,url' });

        // Save internal links for this chunk
        const linkRows: {
          project_id: string;
          source_url: string;
          target_url: string;
          anchor_text: string;
        }[] = [];

        for (const page of validPages) {
          for (const link of page.internal_links) {
            linkRows.push({
              project_id: projectId,
              source_url: page.url,
              target_url: link.target_url,
              anchor_text: link.anchor_text,
            });
          }
        }

        if (linkRows.length > 0) {
          await supabaseAdmin.from('internal_links').insert(linkRows);
        }

        // Update live progress in projects table
        await supabaseAdmin
          .from('projects')
          .update({ crawled_pages: totalCrawled })
          .eq('id', projectId);
      }
    }

    console.log(`[Crawler] Successfully parsed and stored ${totalCrawled} pages in Supabase`);

    // 4. Run Module 2: Automated Content Audit
    console.log(`[Crawler] Running Module 2 Content Audit`);
    await supabaseAdmin.from('projects').update({ status: 'auditing' }).eq('id', projectId);
    await runContentAudit(projectId);

    // 5. Run Module 3 & 4: Semantic Mapping & Gap Engine with Gemini AI
    console.log(`[Crawler] Running Module 3 & 4 AI Semantic Mapping`);
    await supabaseAdmin.from('projects').update({ status: 'mapping' }).eq('id', projectId);
    await generateSemanticClustersAndGaps(projectId, domain);

    // 6. Mark project completed
    await supabaseAdmin
      .from('projects')
      .update({
        status: 'completed',
        crawl_completed_at: new Date().toISOString(),
      })
      .eq('id', projectId);

    console.log(`[Crawler] Complete audit & SCN mapping finished in ${Math.round((Date.now() - auditStartTime) / 1000)}s for ${domain}!`);
  } catch (err) {
    console.error(`[Crawler] Audit failed for project ${projectId}:`, err);
    await supabaseAdmin
      .from('projects')
      .update({
        status: 'failed',
      })
      .eq('id', projectId);
  }
}
