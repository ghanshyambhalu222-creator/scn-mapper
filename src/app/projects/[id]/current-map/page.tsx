import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import { Network, Layers, FileText, CheckCircle2 } from 'lucide-react';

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
    .eq('project_id', id);

  // Fetch pages sample
  const { data: pages } = await supabase
    .from('pages')
    .select('id, url, title, h1, word_count')
    .eq('project_id', id)
    .limit(50);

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
            Visual breakdown of how your existing pages map into topical entities, clusters, and search intents.
          </p>
        </div>

        {/* Topic Clusters Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {!clusters || clusters.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
              <Network className="w-8 h-8 text-cyan-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No topic clusters extracted yet.</p>
              <p className="text-xs text-slate-400 mt-1">Run an audit crawl to let Gemini AI extract entities and clusters.</p>
            </div>
          ) : (
            clusters.map((c) => (
              <div
                key={c.id}
                className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded">
                      Cluster Authority: {c.authority_score || 70}%
                    </span>
                    <span className="text-xs text-slate-400">{c.page_count} pages</span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2">{c.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4">
                    {c.description || 'Core thematic entity cluster discovered by semantic analysis.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Topical Node</span>
                  </span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Existing Content Nodes Table */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Discovered Knowledge Nodes ({pages?.length || 0})
            </h3>
          </div>

          <div className="divide-y divide-slate-800/80">
            {pages?.map((p) => (
              <div key={p.id} className="p-4 hover:bg-slate-800/30 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-white truncate">{p.title || p.h1 || p.url}</h4>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-cyan-400 font-mono hover:underline truncate block"
                  >
                    {p.url}
                  </a>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-xs font-mono text-slate-400">{p.word_count} words</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
