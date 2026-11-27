import { createClient } from '@supabase/supabase-js';
import { geminiModel } from '../gemini';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function generateSemanticClustersAndGaps(projectId: string, domain: string) {
  // 1. Fetch crawled pages for context
  const { data: pages } = await supabaseAdmin
    .from('pages')
    .select('id, url, title, h1, h2_headings, word_count')
    .eq('project_id', projectId)
    .limit(100);

  if (!pages || pages.length === 0) return;

  const pageSampleSummary = pages.slice(0, 40).map((p) => ({
    id: p.id,
    url: p.url,
    title: p.title || '',
    h1: p.h1 || '',
    subheadings: (p.h2_headings || []).slice(0, 4),
  }));

  const prompt = `
You are an elite SEO Knowledge Graph and Semantic Content Network (SCN) architect.
Analyze the following crawled pages from the website "${domain}":

PAGES INVENTORY (sample of ${pageSampleSummary.length} pages):
${JSON.stringify(pageSampleSummary, null, 2)}

YOUR TASK:
Construct two networks:
1. CURRENT SEMANTIC NETWORK: Group the existing pages into 3 to 6 major Topic Clusters. Extract key entities and search intents.
2. RECOMMENDED TARGET NETWORK: Identify 6 to 12 crucial content gaps (topics, subtopics, entities) that MUST be created to complete topical authority across these clusters.
3. INTERNAL LINK RECOMMENDATIONS: Specify 4 to 8 high-impact internal links between existing pages to fix orphan or weak nodes.
4. PUBLISHING ROADMAP: Sequence the missing content gaps into phases (Phase 1: Foundation Pillars, Phase 2: Supporting Subtopics, Phase 3: Authority Expansion) with rationale.

RESPOND ONLY WITH VALID JSON matching this exact structure:
{
  "clusters": [
    {
      "name": "Topic Cluster Name",
      "description": "Short explanation of cluster scope",
      "authority_score": 75,
      "page_ids": ["sample-page-id-from-inventory"]
    }
  ],
  "gaps": [
    {
      "cluster_name": "Topic Cluster Name",
      "topic": "Specific Missing Topic or Subtopic",
      "angle": "Content angle or format (e.g. In-Depth Guide, Comparison, Troubleshooting)",
      "search_intent": "informational" | "commercial" | "transactional",
      "priority_score": 9,
      "recommended_title": "SEO Optimized H1 Title for the new page",
      "reason": "Why this page is necessary for topical completeness"
    }
  ],
  "link_recommendations": [
    {
      "source_url": "url-from-inventory",
      "target_url": "url-from-inventory",
      "suggested_anchor_text": "Contextual semantic anchor text",
      "placement": "body",
      "priority": "high",
      "reason": "Why linking these two establishes topical flow"
    }
  ],
  "roadmap": [
    {
      "sequence_order": 1,
      "topic_title": "Recommended Title from gaps",
      "phase": "Phase 1: Foundation Pillars",
      "rationale": "Why publish this first"
    }
  ]
}
`;

  try {
    const response = await geminiModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.response.text();
    const result = JSON.parse(responseText);

    // Clean old records for this project if re-running
    await supabaseAdmin.from('topic_clusters').delete().eq('project_id', projectId);
    await supabaseAdmin.from('content_gaps').delete().eq('project_id', projectId);
    await supabaseAdmin.from('link_recommendations').delete().eq('project_id', projectId);
    await supabaseAdmin.from('publishing_roadmap').delete().eq('project_id', projectId);

    // Save Topic Clusters
    const clusterMap = new Map<string, string>();

    if (Array.isArray(result.clusters)) {
      for (const c of result.clusters) {
        const { data: newCluster } = await supabaseAdmin
          .from('topic_clusters')
          .insert({
            project_id: projectId,
            name: c.name,
            description: c.description,
            authority_score: c.authority_score || 70,
            page_count: Array.isArray(c.page_ids) ? c.page_ids.length : 1,
          })
          .select('id, name')
          .single();

        if (newCluster) {
          clusterMap.set(c.name.toLowerCase(), newCluster.id);
        }
      }
    }

    // Save Content Gaps
    const gapMap = new Map<string, string>();

    if (Array.isArray(result.gaps)) {
      for (const g of result.gaps) {
        const clusterId = g.cluster_name ? clusterMap.get(g.cluster_name.toLowerCase()) : null;

        const { data: newGap } = await supabaseAdmin
          .from('content_gaps')
          .insert({
            project_id: projectId,
            cluster_id: clusterId,
            topic: g.topic,
            angle: g.angle,
            search_intent: g.search_intent || 'informational',
            priority_score: g.priority_score || 7,
            recommended_title: g.recommended_title,
            reason: g.reason,
            status: 'recommended',
          })
          .select('id, recommended_title')
          .single();

        if (newGap) {
          gapMap.set(g.recommended_title.toLowerCase(), newGap.id);
        }
      }
    }

    // Save Link Recommendations
    if (Array.isArray(result.link_recommendations)) {
      const linkInserts = result.link_recommendations.map((l: { source_url: string; target_url: string; suggested_anchor_text: string; placement: string; priority: string; reason: string }) => ({
        project_id: projectId,
        source_url: l.source_url,
        target_url: l.target_url,
        suggested_anchor_text: l.suggested_anchor_text,
        placement: l.placement || 'body',
        priority: l.priority || 'high',
        reason: l.reason,
      }));

      await supabaseAdmin.from('link_recommendations').insert(linkInserts);
    }

    // Save Publishing Roadmap
    if (Array.isArray(result.roadmap)) {
      for (const r of result.roadmap) {
        // Find gap id by title match
        const gapId = gapMap.get((r.topic_title || '').toLowerCase()) || Array.from(gapMap.values())[0];

        if (gapId) {
          await supabaseAdmin.from('publishing_roadmap').insert({
            project_id: projectId,
            gap_id: gapId,
            sequence_order: r.sequence_order || 1,
            phase: r.phase || 'Phase 1: Foundation Pillars',
            rationale: r.rationale || '',
          });
        }
      }
    }

    console.log(`[AI] Successfully mapped clusters, gaps, links, and roadmap!`);
  } catch (err) {
    console.error(`[AI] Semantic mapping failed:`, err);
  }
}
