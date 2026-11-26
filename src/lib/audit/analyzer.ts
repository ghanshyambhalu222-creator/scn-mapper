import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function runContentAudit(projectId: string) {
  // 1. Fetch all pages for the project
  const { data: pages, error: pageErr } = await supabaseAdmin
    .from('pages')
    .select('id, url, canonical_url, title, meta_description, h1, word_count, is_indexed')
    .eq('project_id', projectId);

  if (pageErr || !pages || pages.length === 0) {
    return;
  }

  // 2. Fetch all internal links to count inbound links
  const { data: links } = await supabaseAdmin
    .from('internal_links')
    .select('target_url')
    .eq('project_id', projectId);

  const inboundCounts = new Map<string, number>();
  if (links) {
    for (const l of links) {
      const cleanTarget = l.target_url.replace(/\/$/, '');
      inboundCounts.set(cleanTarget, (inboundCounts.get(cleanTarget) || 0) + 1);
    }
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

    // Check 1: Missing H1
    if (!page.h1 || page.h1.trim().length === 0) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'missing_h1',
        severity: 'high',
        title: 'Missing H1 Heading',
        description: `Page ${page.url} does not have a primary H1 heading tag.`,
        recommendation: 'Add a clear, descriptive H1 tag that matches the main entity and user search intent.',
      });
    }

    // Check 2: Thin Content (< 300 words)
    if (page.word_count < 300 && page.is_indexed) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'thin_content',
        severity: 'high',
        title: 'Thin Content Detected',
        description: `Page has only ${page.word_count} words. Search engines may consider this low-value or incomplete.`,
        recommendation: 'Expand content with subtopics, FAQs, and entity attributes to reach at least 800+ words.',
      });
    }

    // Check 3: Orphan Page (0 inbound internal links)
    if (inCount === 0) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'orphan_page',
        severity: 'high',
        title: 'Orphan Page (Zero Internal Links)',
        description: 'No other pages on your website link to this URL. Search bots and users cannot find it naturally.',
        recommendation: 'Add contextual links to this page from relevant category hubs or related articles.',
      });
    } else if (inCount < 2) {
      // Check 4: Weak Internal Linking (< 2 inbound links)
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'weak_internal_links',
        severity: 'medium',
        title: 'Weak Internal Linking',
        description: `Only ${inCount} internal link points to this page, limiting authority flow.`,
        recommendation: 'Add 2–3 contextual links with descriptive semantic anchors from related topic cluster pages.',
      });
    }

    // Check 5: Missing or Short Meta Description
    if (!page.meta_description || page.meta_description.length < 50) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'missing_meta_description',
        severity: 'low',
        title: 'Missing or Short Meta Description',
        description: 'Meta description is missing or under 50 characters.',
        recommendation: 'Write an enticing 140–160 character meta description containing your target entity.',
      });
    }

    // Check 6: Canonical URL Mismatch
    if (page.canonical_url && page.canonical_url.replace(/\/$/, '') !== cleanUrl) {
      issues.push({
        project_id: projectId,
        page_id: page.id,
        issue_type: 'canonical_issue',
        severity: 'medium',
        title: 'Canonical URL Divergence',
        description: `Canonical points to ${page.canonical_url} instead of self-referencing.`,
        recommendation: 'Verify if this page is intended to be canonicalized to an alternative URL or if it is a configuration mistake.',
      });
    }
  }

  // Insert audit issues in batches
  if (issues.length > 0) {
    for (let i = 0; i < issues.length; i += 100) {
      const slice = issues.slice(i, i + 100);
      await supabaseAdmin.from('audit_issues').insert(slice);
    }
  }
}
