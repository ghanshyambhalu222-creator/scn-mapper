import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function extractKeywords(str: string): string[] {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length > 3 && !['with', 'from', 'that', 'this', 'your', 'about', 'guide', 'best'].includes(w));
}

function findBestSourcePage(targetPage: any, allPages: any[]): any {
  const targetKeywords = extractKeywords(targetPage.title || targetPage.h1 || targetPage.url);
  let bestScore = -1;
  let bestPage = null;

  for (const candidate of allPages) {
    if (candidate.id === targetPage.id) continue;
    const candidateKeywords = extractKeywords(candidate.title || candidate.h1 || candidate.url);

    // Calculate keyword overlap
    let overlap = 0;
    for (const kw of targetKeywords) {
      if (candidateKeywords.includes(kw)) overlap += 2;
    }

    // Prefer pages with reasonable word count (> 500)
    if (candidate.word_count > 500) overlap += 1;

    if (overlap > bestScore) {
      bestScore = overlap;
      bestPage = candidate;
    }
  }

  // Fallback to highest word count page if no keyword overlap
  if (!bestPage && allPages.length > 1) {
    bestPage = allPages.find((p) => p.id !== targetPage.id) || allPages[0];
  }

  return bestPage;
}

function generateCleanAnchor(title: string, h1: string): string {
  const raw = h1 || title || 'guide';
  const clean = raw
    .replace(/\|\s*.*$/, '')
    .replace(/-\s*.*$/, '')
    .replace(/^(the|a|an)\s+/i, '')
    .trim();

  return clean.length > 5 ? clean.toLowerCase() : 'comprehensive guide';
}

function generateOptimizedMeta(title: string, h1: string, domain: string): string {
  const coreTopic = (h1 || title || 'digital strategies')
    .replace(/\|\s*.*$/, '')
    .replace(/-\s*.*$/, '')
    .trim();

  return `Explore comprehensive insights on ${coreTopic}. Learn actionable strategies, best practices, and expert tips to maximize your results with ${domain}.`;
}

function generateOptimizedH1(title: string): string {
  const clean = (title || 'Complete Topical Guide')
    .replace(/\|\s*.*$/, '')
    .replace(/-\s*.*$/, '')
    .trim();
  return clean;
}

export async function runContentAudit(projectId: string) {
  // 1. Fetch all pages for the project
  const { data: pages, error: pageErr } = await supabaseAdmin
    .from('pages')
    .select('id, url, canonical_url, title, meta_description, h1, word_count, is_indexed')
    .eq('project_id', projectId);

  if (pageErr || !pages || pages.length === 0) {
    return;
  }

  // 2. Fetch domain name
  const { data: project } = await supabaseAdmin
    .from('projects')
    .select('domain')
    .eq('id', projectId)
    .single();

  const domain = project?.domain || 'your website';

  // 3. Fetch all internal links to count inbound links
  const { data: links } = await supabaseAdmin
    .from('internal_links')
    .select('source_url, target_url')
    .eq('project_id', projectId);

  const inboundCounts = new Map<string, number>();
  if (links) {
    for (const l of links) {
      const cleanTarget = l.target_url.replace(/\/$/, '');
      inboundCounts.set(cleanTarget, (inboundCounts.get(cleanTarget) || 0) + 1);
    }
  }

  // Update inbound counts on pages table
  for (const page of pages) {
    const cleanUrl = page.url.replace(/\/$/, '');
    const inCount = inboundCounts.get(cleanUrl) || 0;
    await supabaseAdmin
      .from('pages')
      .update({ inbound_internal_links_count: inCount })
      .eq('id', page.id);
  }

  const issues: {
    project_id: string;
    page_id: string;
    issue_type: string;
    severity: 'high' | 'medium' | 'low' | 'info';
    title: string;
    description: string;
    recommendation: string;
  }[] = [];

  for (const page of pages) {
    const cleanUrl = page.url.replace(/\/$/, '');
    const inCount = inboundCounts.get(cleanUrl) || 0;
    const bestSource = findBestSourcePage(page, pages);
    const anchorText = generateCleanAnchor(page.title || '', page.h1 || '');

    // Check 1: Missing H1
    if (!page.h1 || page.h1.trim().length === 0) {
      const suggestedH1 = generateOptimizedH1(page.title || '');
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'missing_h1',
        severity: 'high',
        title: 'Missing H1 Heading Tag',
        description: `Page has no <h1> heading tag. Googlebot relies on H1 as the primary semantic signal for page intent.`,
        recommendation: JSON.stringify({
          type: 'heading_fix',
          current: 'None (Missing <h1> tag in HTML)',
          suggested: suggestedH1,
          reason: 'Adding an exact-match H1 clarifies search intent, aligns with target SERP queries, and anchors topic hierarchy for crawlers.',
        }),
      });
    }

    // Check 2: Thin Content (< 300 words)
    if (page.word_count < 300 && page.is_indexed) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'thin_content',
        severity: 'high',
        title: 'Thin Content Detected (< 300 words)',
        description: `Page contains only ${page.word_count} words. Search engines treat thin content as low-quality or incomplete knowledge nodes.`,
        recommendation: JSON.stringify({
          type: 'content_expansion',
          current: `${page.word_count} words`,
          suggested: 'Expand to 800–1,200 words',
          action: 'Add practical examples, step-by-step instructions, and an FAQ section covering relevant entity queries.',
          reason: 'Comprehensive topical depth is essential to satisfy user search intent and qualify for knowledge graph indexing.',
        }),
      });
    }

    // Check 3: Orphan Page (0 inbound internal links)
    if (inCount === 0) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'orphan_page',
        severity: 'high',
        title: 'Orphan Page (Zero Inbound Internal Links)',
        description: 'No other pages on your site link to this URL. Search bots and users cannot discover or navigate to it naturally.',
        recommendation: JSON.stringify({
          type: 'internal_link_fix',
          source_url: bestSource?.url || `https://${domain}`,
          source_title: bestSource?.title || 'Related Pillar Article',
          target_url: page.url,
          suggested_anchor: anchorText,
          placement: 'Within the first 2-3 paragraphs of the body content',
          reason: `Connect this isolated page to "${bestSource?.title || 'pillar page'}" using descriptive anchor text "${anchorText}" to immediately pass PageRank equity and incorporate it into the semantic cluster.`,
        }),
      });
    } else if (inCount < 2) {
      // Check 4: Weak Internal Linking (< 2 inbound links)
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'weak_internal_links',
        severity: 'medium',
        title: 'Weak Internal Linking (Only 1 Link Found)',
        description: `Only ${inCount} internal link points to this page, limiting authority distribution and topic cluster signals.`,
        recommendation: JSON.stringify({
          type: 'internal_link_fix',
          source_url: bestSource?.url || `https://${domain}`,
          source_title: bestSource?.title || 'Related Article',
          target_url: page.url,
          suggested_anchor: anchorText,
          placement: 'Contextual in-body reference',
          reason: `Add a 2nd internal link from "${bestSource?.title || 'related article'}" with anchor "${anchorText}" to reinforce thematic connection and stabilize rankings.`,
        }),
      });
    }

    // Check 5: Missing or Short Meta Description (< 50 chars)
    if (!page.meta_description || page.meta_description.length < 50) {
      const currentDesc = page.meta_description ? `"${page.meta_description}" (${page.meta_description.length} chars - too short)` : 'None (Missing meta description tag)';
      const suggestedMeta = generateOptimizedMeta(page.title || '', page.h1 || '', domain);
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'missing_meta_description',
        severity: 'low',
        title: 'Missing or Under-Optimized Meta Description',
        description: 'Page lacks a compelling, snippet-optimized meta description for search engine result pages.',
        recommendation: JSON.stringify({
          type: 'meta_fix',
          current: currentDesc,
          suggested: suggestedMeta,
          char_count: suggestedMeta.length,
          reason: 'A compelling 145-160 character description increases Organic Click-Through Rate (CTR) by up to 28% and confirms topical relevance for searchers.',
        }),
      });
    }
  }

  // Clean old issues & insert fresh analyzed issues
  await supabaseAdmin.from('audit_issues').delete().eq('project_id', projectId);

  for (let i = 0; i < issues.length; i += 50) {
    const slice = issues.slice(i, i + 50);
    await supabaseAdmin.from('audit_issues').insert(slice);
  }

  console.log(`[Audit Analyzer] Successfully generated ${issues.length} detailed actionable audit issues.`);
}
