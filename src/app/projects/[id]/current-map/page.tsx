import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import Link from 'next/link';
import { Network, Layers, FileText, CheckCircle2, ArrowRight, Sparkles, AlertCircle, PlusCircle } from 'lucide-react';

interface CurrentMapPageProps {
  params: Promise<{ id: string }>;
}

export default async function CurrentMapPage({ params }: CurrentMapPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) notFound();

  // Fetch topic clusters
  const { data: clusters } = await supabase
    .from('topic_clusters')
    .select('*')
    .eq('project_id', id)
    .order('authority_score', { ascending: false });

  // Fetch content gaps to match with clusters
  const { data: gaps } = await supabase
    .from('content_gaps')
    .select('*')
    .eq('project_id', id);

  // Fetch pages sample
  const { data: pages } = await supabase
    .from('pages')
    .select('id, url, title, h1, word_count, inbound_internal_links_count')
    .eq('project_id', id)
    .order('word_count', { ascending: false });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-2">
            <Network className="w-3.5 h-3.5" />
            <span>Module 3: Live Semantic Knowledge Graph</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Current Semantic Content Network</h2>
          <p className="text-sm text-slate-400 mt-1">
            Visual breakdown of your existing topical clusters, cluster maturity, and exactly which blogs and supporting content each topic needs to achieve 100% topical authority.
          </p>
        </div>

        {/* Topic Clusters Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {!clusters || clusters.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
              <Network className="w-8 h-8 text-cyan-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No topic clusters extracted yet.</p>
              <p className="text-xs text-slate-400 mt-1">Run an audit crawl to let Gemini AI extract entities and clusters.</p>
            </div>
          ) : (
            clusters.map((c) => {
              // Find gaps assigned to this cluster
              const clusterGaps = (gaps || []).filter(
                (g) => g.cluster_id === c.id || (g.topic && c.name && g.topic.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))
              );

              const isMatured = (c.authority_score || 70) >= 85;

              return (
                <div
                  key={c.id}
                  className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-mono px-2.5 py-0.5 rounded-full border ${
                            isMatured
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40'
                              : 'bg-amber-950/60 text-amber-300 border-amber-800/40'
                          }`}
                        >
                          Topical Authority: {c.authority_score || 70}%
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {c.page_count} {c.page_count === 1 ? 'Page' : 'Pages'}
                        </span>
                      </div>

                      <span
                        className={`text-xs font-semibold flex items-center gap-1 ${
                          isMatured ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {isMatured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                        {isMatured ? 'Mature Cluster' : 'Needs Expansion'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-white mb-1.5">{c.name}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {c.description || 'Core thematic entity cluster discovered by semantic analysis.'}
                      </p>
                    </div>

                    {/* Content Needs Diagnosis (What this topic needs) */}
                    <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wide">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>What This Topic Needs to Dominate</span>
                      </div>

                      {clusterGaps.length > 0 ? (
                        <div className="space-y-2 pt-1">
                          <p className="text-xs text-slate-300">
                            To achieve complete topical depth and prevent search engine leakage, this cluster requires {clusterGaps.length} more targeted content pieces:
                          </p>
                          <ul className="space-y-1.5">
                            {clusterGaps.slice(0, 3).map((g) => (
                              <li key={g.id} className="text-xs text-slate-300 flex items-start gap-1.5">
                                <PlusCircle className="w-3.5 h-3.5 text-fuchsia-400 flex-shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-semibold text-white">{g.recommended_title}</span>
                                  <span className="text-[11px] text-slate-400 ml-1">({g.angle})</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          This cluster has strong foundational coverage. Focus on reinforcing internal links from subtopics up to your pillar page.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer link to Gap & Workspace */}
                  <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{clusterGaps.length} Actionable Gaps</span>
                    </span>

                    <Link
                      href={`/projects/${project.id}/gap-map`}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <span>Explore Topic Gaps</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Existing Content Nodes Table */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Discovered Knowledge Nodes ({pages?.length || 0})
            </h3>
            <span className="text-xs text-slate-400">Active pages mapped into your semantic graph</span>
          </div>

          <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto">
            {pages?.map((p) => (
              <div key={p.id} className="p-4 hover:bg-slate-800/20 transition-colors flex items-center justify-between gap-4 text-xs">
                <div className="max-w-xl truncate">
                  <div className="font-semibold text-white truncate">{p.title || p.url}</div>
                  <div className="text-slate-400 font-mono text-[11px] truncate">{p.url}</div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <span className="text-slate-400 font-mono">{p.word_count} words</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px] font-mono">
                    {p.inbound_internal_links_count || 0} Inbound Links
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
