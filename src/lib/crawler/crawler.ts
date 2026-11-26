import { createClient } from '@supabase/supabase-js';
import { discoverUrlsFromSitemaps } from './sitemap';
import { parseHtml, ParsedPageData } from './parser';
import { runContentAudit } from '../audit/analyzer';
import { generateSemanticClustersAndGaps } from '../ai/semantic-mapper';

// Use Supabase Service Role for background worker so it bypasses RLS
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function runFullWebsiteAudit(projectId: string, domain: string) {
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

    // 2. Discover URLs from sitemaps
    const urls = await discoverUrlsFromSitemaps(domain, 500);
    console.log(`[Crawler] Discovered ${urls.length} URLs from sitemaps`);

    await supabaseAdmin
      .from('projects')
      .update({
        total_pages: urls.length,
      })
      .eq('id', projectId);

    // 3. Crawl pages with concurrency
    const concurrency = 4;
    const crawledPages: ParsedPageData[] = [];
    let completedCount = 0;

    for (let i = 0; i < urls.length; i += concurrency) {
      const chunk = urls.slice(i, i + concurrency);
      const results = await Promise.all(
        chunk.map(async (url) => {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);

            const res = await fetch(url, {
              signal: controller.signal,
              headers: {
                'User-Agent': 'SCNMapperBot/1.0 (+https://scn-mapper.vercel.app)',
                Accept: 'text/html,application/xhtml+xml',
              },
            });

            clearTimeout(timeout);

            if (!res.ok) return null;
            const html = await res.text();
            return parseHtml(html, url, domain);
          } catch {
            return null;
          }
        })
      );

      for (const res of results) {
        if (res) crawledPages.push(res);
      }

      completedCount += chunk.length;

      // Update progress in database every 10 pages
      if (completedCount % 10 === 0 || completedCount >= urls.length) {
        await supabaseAdmin
          .from('projects')
          .update({ crawled_pages: crawledPages.length })
          .eq('id', projectId);
      }
    }

    console.log(`[Crawler] Successfully parsed ${crawledPages.length} pages`);

    // 4. Batch insert pages into Supabase
    if (crawledPages.length > 0) {
      const pageRows = crawledPages.map((p) => ({
        project_id: projectId,
        url: p.url,
        canonical_url: p.canonical_url,
        title: p.title,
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

      // Insert pages in chunks of 50
      for (let i = 0; i < pageRows.length; i += 50) {
        const slice = pageRows.slice(i, i + 50);
        await supabaseAdmin.from('pages').upsert(slice, { onConflict: 'project_id,url' });
      }

      // Collect all internal links
      const linkRows: {
        project_id: string;
        source_url: string;
        target_url: string;
        anchor_text: string;
      }[] = [];

      for (const page of crawledPages) {
        for (const link of page.internal_links) {
          linkRows.push({
            project_id: projectId,
            source_url: page.url,
            target_url: link.target_url,
            anchor_text: link.anchor_text,
          });
        }
      }

      for (let i = 0; i < linkRows.length; i += 100) {
        const slice = linkRows.slice(i, i + 100);
        await supabaseAdmin.from('internal_links').insert(slice);
      }
    }

    // 5. Run Module 2: Automated Content Audit
    console.log(`[Crawler] Running Module 2 Content Audit`);
    await supabaseAdmin.from('projects').update({ status: 'auditing' }).eq('id', projectId);
    await runContentAudit(projectId);

    // 6. Run Module 3 & 4: Semantic Mapping & Gap Engine with Gemini AI
    console.log(`[Crawler] Running Module 3 & 4 AI Semantic Mapping`);
    await supabaseAdmin.from('projects').update({ status: 'mapping' }).eq('id', projectId);
    await generateSemanticClustersAndGaps(projectId, domain);

    // 7. Mark project completed
    await supabaseAdmin
      .from('projects')
      .update({
        status: 'completed',
        crawl_completed_at: new Date().toISOString(),
      })
      .eq('id', projectId);

    console.log(`[Crawler] Audit & SCN mapping completed for ${domain}!`);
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
