export type ProjectStatus = 'queued' | 'crawling' | 'auditing' | 'mapping' | 'completed' | 'failed';

export interface Project {
  id: string;
  user_id: string;
  domain: string;
  status: ProjectStatus;
  total_pages: number;
  crawled_pages: number;
  crawl_started_at?: string;
  crawl_completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CrawledPage {
  id: string;
  project_id: string;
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
  inbound_internal_links_count: number;
  outbound_internal_links_count: number;
  created_at: string;
}

export interface InternalLink {
  id: string;
  project_id: string;
  source_url: string;
  target_url: string;
  anchor_text: string;
  placement: string;
  created_at: string;
}

export interface AuditIssue {
  id: string;
  project_id: string;
  page_id?: string;
  issue_type: 'thin_content' | 'missing_h1' | 'orphan_page' | 'weak_internal_links' | 'missing_meta_description' | 'canonical_issue' | 'other';
  severity: 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  recommendation: string;
  created_at: string;
  page_url?: string;
}

export interface TopicCluster {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  pillar_page_id?: string;
  page_count: number;
  authority_score: number;
  created_at: string;
}

export interface TopicEntity {
  id: string;
  project_id: string;
  cluster_id?: string;
  page_id?: string;
  name: string;
  entity_type: 'entity' | 'topic' | 'subtopic' | 'attribute' | 'concept';
  search_intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  created_at: string;
}

export type GapStatus = 'recommended' | 'planned' | 'in_progress' | 'published' | 'completed';

export interface ContentGap {
  id: string;
  project_id: string;
  cluster_id?: string;
  topic: string;
  angle: string;
  search_intent: string;
  priority_score: number;
  recommended_title: string;
  reason: string;
  status: GapStatus;
  notes?: string;
  created_at: string;
}

export interface ContentBrief {
  id: string;
  project_id: string;
  gap_id: string;
  h1: string;
  slug: string;
  target_word_count: number;
  outline: {
    heading: string;
    level: 'h2' | 'h3';
    key_points: string[];
  }[];
  target_entities: string[];
  internal_links_to_add: {
    target_url: string;
    anchor_text: string;
    context: string;
  }[];
  pages_to_link_from: {
    source_url: string;
    suggested_anchor: string;
  }[];
  meta_description_prompt?: string;
  created_at: string;
}

export interface LinkRecommendation {
  id: string;
  project_id: string;
  source_url: string;
  target_url: string;
  suggested_anchor_text: string;
  placement: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
  created_at: string;
}

export interface PublishingRoadmapItem {
  id: string;
  project_id: string;
  gap_id: string;
  sequence_order: number;
  phase: string;
  rationale: string;
  created_at: string;
  gap?: ContentGap;
}
