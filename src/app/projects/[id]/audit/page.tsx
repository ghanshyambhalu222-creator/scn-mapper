import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  ExternalLink,
  Link2,
  ArrowRight,
  Sparkles,
  FileText,
  Copy,
} from 'lucide-react';

interface AuditPageProps {
  params: Promise<{ id: string }>;
}

export default async function ContentAuditPage({ params }: AuditPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) notFound();

  // Fetch audit issues with page details
  const { data: issues } = await supabase
    .from('audit_issues')
    .select('*, pages(url, title, h1, word_count, meta_description)')
    .eq('project_id', id)
    .order('severity', { ascending: true });

  const highCount = issues?.filter((i) => i.severity === 'high').length || 0;
  const medCount = issues?.filter((i) => i.severity === 'medium').length || 0;
  const lowCount = issues?.filter((i) => i.severity === 'low').length || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Module 2: Complete Actionable Content & Technical Audit</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">On-Page, Internal Linking & Quality Audit</h2>
          <p className="text-sm text-slate-400 mt-1">
            Every issue detected includes a <strong>ready-to-execute solution</strong>: exact source pages to link from, suggested semantic anchor texts, and AI-optimized titles &amp; meta descriptions with rationale so you can take action with complete trust.
          </p>
        </div>

        {/* Severity Metrics */}
        <div className="grid grid-cols-3 gap-4 sm:gap-6">
          <div className="p-5 rounded-2xl bg-red-950/20 border border-red-900/40">
            <div className="flex items-center gap-2 text-red-400 mb-1">
              <AlertCircle className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">High Severity</span>
            </div>
            <p className="text-3xl font-bold text-white">{highCount}</p>
            <p className="text-xs text-slate-400 mt-1">Orphan pages &amp; missing H1s</p>
          </div>

          <div className="p-5 rounded-2xl bg-amber-950/20 border border-amber-900/40">
            <div className="flex items-center gap-2 text-amber-400 mb-1">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Medium Severity</span>
            </div>
            <p className="text-3xl font-bold text-white">{medCount}</p>
            <p className="text-xs text-slate-400 mt-1">Weak internal link flow</p>
          </div>

          <div className="p-5 rounded-2xl bg-blue-950/20 border border-blue-900/40">
            <div className="flex items-center gap-2 text-blue-400 mb-1">
              <Info className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Low Severity</span>
            </div>
            <p className="text-3xl font-bold text-white">{lowCount}</p>
            <p className="text-xs text-slate-400 mt-1">Meta description optimizations</p>
          </div>
        </div>

        {/* Issues List with Complete Actionable Solutions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">
              Actionable Audit Solutions ({issues?.length || 0})
            </h3>
            <span className="text-xs text-slate-400">Complete solutions with source pages &amp; anchor texts</span>
          </div>

          {!issues || issues.length === 0 ? (
            <div className="py-16 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No content problems detected!</p>
              <p className="text-xs text-slate-400 mt-1">Run an audit crawl to analyze all pages.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {issues.map((issue) => {
                let solution: any = null;
                try {
                  solution = JSON.parse(issue.recommendation);
                } catch {
                  solution = null;
                }

                return (
                  <div
                    key={issue.id}
                    className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all space-y-4"
                  >
                    {/* Header: Severity & Title */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            issue.severity === 'high'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                              : issue.severity === 'medium'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {issue.severity} Priority
                        </span>
                        <h4 className="text-base font-bold text-white">{issue.title}</h4>
                      </div>

                      {issue.pages?.url && (
                        <a
                          href={issue.pages.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-slate-400 hover:text-cyan-400 font-mono truncate flex items-center gap-1 self-start sm:self-auto"
                        >
                          <span className="truncate max-w-xs">{issue.pages.url}</span>
                          <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                        </a>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{issue.description}</p>

                    {/* STRUCTURED ACTIONABLE SOLUTION BOX */}
                    {solution && solution.type === 'internal_link_fix' && (
                      <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-900/50 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 uppercase tracking-wide">
                          <Link2 className="w-4 h-4" />
                          <span>Recommended Internal Link Solution</span>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1">
                            <span className="text-slate-500 font-medium">Link From (Source Page):</span>
                            <div className="text-slate-200 font-semibold truncate">
                              {solution.source_title}
                            </div>
                            <a
                              href={solution.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-cyan-400 font-mono text-[11px] hover:underline flex items-center gap-1 truncate"
                            >
                              <span className="truncate">{solution.source_url}</span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                          </div>

                          <div className="space-y-1">
                            <span className="text-slate-500 font-medium">Suggested Contextual Anchor Text:</span>
                            <div>
                              <span className="inline-block px-3 py-1 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-semibold">
                                &quot;{solution.suggested_anchor}&quot;
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              Placement: {solution.placement}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                          <span className="text-indigo-300 font-semibold">Why this works: </span>
                          {solution.reason}
                        </div>
                      </div>
                    )}

                    {solution && solution.type === 'meta_fix' && (
                      <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-900/50 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wide">
                          <Sparkles className="w-4 h-4" />
                          <span>Recommended Meta Description Solution</span>
                        </div>

                        <div className="space-y-2 text-xs">
                          <div>
                            <span className="text-slate-500 font-medium">Current Status: </span>
                            <span className="text-amber-400 font-mono">{solution.current}</span>
                          </div>

                          <div className="space-y-1">
                            <span className="text-slate-500 font-medium">AI-Optimized Meta Description:</span>
                            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 font-sans leading-relaxed">
                              &quot;{solution.suggested}&quot;
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">
                              Length: {solution.char_count} characters (Optimal for mobile &amp; desktop SERPs)
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                          <span className="text-cyan-300 font-semibold">Why this works: </span>
                          {solution.reason}
                        </div>
                      </div>
                    )}

                    {solution && solution.type === 'heading_fix' && (
                      <div className="p-4 rounded-xl bg-slate-950/80 border border-red-900/50 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase tracking-wide">
                          <FileText className="w-4 h-4" />
                          <span>Recommended H1 Heading Tag</span>
                        </div>

                        <div className="space-y-2 text-xs">
                          <div>
                            <span className="text-slate-500 font-medium">Current Status: </span>
                            <span className="text-red-400 font-mono">{solution.current}</span>
                          </div>

                          <div className="space-y-1">
                            <span className="text-slate-500 font-medium">Suggested Optimized H1:</span>
                            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-white font-bold text-sm">
                              &lt;h1&gt;{solution.suggested}&lt;/h1&gt;
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                          <span className="text-red-300 font-semibold">Why this works: </span>
                          {solution.reason}
                        </div>
                      </div>
                    )}

                    {solution && solution.type === 'content_expansion' && (
                      <div className="p-4 rounded-xl bg-slate-950/80 border border-amber-900/50 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wide">
                          <FileText className="w-4 h-4" />
                          <span>Content Expansion Blueprint</span>
                        </div>

                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500">Current Length:</span>
                            <span className="text-red-400 font-mono font-semibold">{solution.current}</span>
                            <span className="text-slate-600">→</span>
                            <span className="text-emerald-400 font-mono font-semibold">{solution.suggested}</span>
                          </div>
                          <p className="text-slate-300 pt-1">{solution.action}</p>
                        </div>

                        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                          <span className="text-amber-300 font-semibold">Why this works: </span>
                          {solution.reason}
                        </div>
                      </div>
                    )}

                    {/* Fallback for unstructured string */}
                    {!solution && (
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-cyan-300 flex items-start gap-2">
                        <span className="font-semibold text-slate-400 flex-shrink-0">Recommendation:</span>
                        <span>{issue.recommendation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
