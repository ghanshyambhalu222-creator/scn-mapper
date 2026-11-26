import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { geminiModel } from '@/lib/gemini';

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { gapId, projectId } = await request.json();

    if (!gapId || !projectId) {
      return NextResponse.json({ error: 'gapId and projectId required' }, { status: 400 });
    }

    // Check if brief already exists
    const { data: existingBrief } = await supabase
      .from('content_briefs')
      .select('*')
      .eq('gap_id', gapId)
      .maybeSingle();

    if (existingBrief) {
      return NextResponse.json({ brief: existingBrief });
    }

    // Fetch gap details
    const { data: gap } = await supabase
      .from('content_gaps')
      .select('*')
      .eq('id', gapId)
      .single();

    // Fetch existing pages for internal linking suggestions
    const { data: pages } = await supabase
      .from('pages')
      .select('url, title')
      .eq('project_id', projectId)
      .limit(20);

    const prompt = `
You are an expert SEO Content Strategist.
Generate a comprehensive, ready-to-write Content Brief for the following missing topic in a Semantic Content Network:

TOPIC: ${gap.topic}
ANGLE: ${gap.angle}
SEARCH INTENT: ${gap.search_intent}
RECOMMENDED TITLE: ${gap.recommended_title}
REASON: ${gap.reason}

EXISTING WEBSITE PAGES (for contextual internal linking):
${JSON.stringify(pages || [], null, 2)}

RESPOND ONLY WITH VALID JSON matching this schema:
{
  "h1": "${gap.recommended_title}",
  "slug": "url-slug-here",
  "target_word_count": 1800,
  "outline": [
    {
      "heading": "H2 Heading Title",
      "level": "h2",
      "key_points": [
        "Key entity or attribute to explain",
        "Questions answered"
      ]
    },
    {
      "heading": "H3 Subheading Title",
      "level": "h3",
      "key_points": [
        "Specific point"
      ]
    }
  ],
  "target_entities": [
    "Entity 1",
    "Entity 2",
    "Entity 3"
  ],
  "internal_links_to_add": [
    {
      "target_url": "relevant-url-from-existing-pages",
      "anchor_text": "Descriptive anchor text",
      "context": "Where in the article to insert this link"
    }
  ],
  "pages_to_link_from": [
    {
      "source_url": "relevant-url-from-existing-pages",
      "suggested_anchor": "Anchor text to place on that existing page"
    }
  ],
  "meta_description_prompt": "150-character enticing meta description"
}
`;

    const aiRes = await geminiModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(aiRes.response.text());

    // Insert brief into database
    const { data: newBrief, error: insertErr } = await supabase
      .from('content_briefs')
      .insert({
        project_id: projectId,
        gap_id: gapId,
        h1: parsed.h1 || gap.recommended_title,
        slug: parsed.slug || 'new-guide',
        target_word_count: parsed.target_word_count || 1500,
        outline: parsed.outline || [],
        target_entities: parsed.target_entities || [],
        internal_links_to_add: parsed.internal_links_to_add || [],
        pages_to_link_from: parsed.pages_to_link_from || [],
        meta_description_prompt: parsed.meta_description_prompt || '',
      })
      .select()
      .single();

    if (insertErr) {
      throw insertErr;
    }

    return NextResponse.json({ brief: newBrief });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate brief';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
