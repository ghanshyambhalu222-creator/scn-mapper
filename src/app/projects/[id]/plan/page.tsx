import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import { Workflow, Link2, Calendar, ArrowRight, ExternalLink } from 'lucide-react';

interface PlanPageProps {
  params: Promise<{ id: string }>;
}

export default async function PublishingPlanPage({ params }: PlanPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) notFound();

  // Fetch link recommendations
  const { data: linkRecs } = await supabase
    .from('link_recommendations')
    .select('*')
    .eq('project_id', id);

  // Fetch publishing roadmap
  const { data: roadmap } = await supabase
    .from('publishing_roadmap')
    .select('*, content_gaps(*)')
    .eq('project_id', id)
    .order('sequence_order', { ascending: true });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-2">
            <Workflow className="w-3.5 h-3.5" />
            <span>Module 5: Sequenced Content Rollout & Internal Link Architecture</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Publishing & Internal Linking Plan</h2>
          <p className="text-sm text-slate-400 mt-1">
            Exact sequence to publish new nodes and specific contextual anchor texts to connect related pages.
          </p>
        </div>

        {/* Section 1: Sequenced Publishing Roadmap */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-cyan-400" />
            <h3 className="text-lg font-bold text-white">Sequenced Publishing Order</h3>
          </div>

          <div className="space-y-4">
            {!roadmap || roadmap.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
                No roadmap items generated yet. Run an audit to sequence topics.
              </div>
            ) : (
              roadmap.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-start gap-4 hover:border-slate-700 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-800 uppercase">
                        {item.phase}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white">
                      {item.content_gaps?.recommended_title || 'Content Node'}
                    </h4>
                    <p className="text-xs text-slate-400">{item.rationale}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section 2: High-Impact Internal Link Recommendations */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold text-white">Recommended Internal Link Connections</h3>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {!linkRecs || linkRecs.length === 0 ? (
              <div className="col-span-full p-8 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
                No link recommendations mapped yet.
              </div>
            ) : (
              linkRecs.map((link) => (
                <div
                  key={link.id}
                  className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 hover:border-indigo-500/40 transition-all"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-semibold">
                      {link.priority.toUpperCase()} PRIORITY
                    </span>
                    <span className="text-slate-400">Place in: {link.placement}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">SOURCE PAGE (Add link here):</span>
                      <a href={link.source_url} target="_blank" rel="noreferrer" className="text-cyan-400 font-mono truncate block hover:underline">
                        {link.source_url}
                      </a>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">TARGET PAGE:</span>
                      <a href={link.target_url} target="_blank" rel="noreferrer" className="text-slate-300 font-mono truncate block hover:underline">
                        {link.target_url}
                      </a>
                    </div>
                  </div>

                  <div className="text-xs">
                    <span className="text-slate-400">Suggested Anchor Text: </span>
                    <strong className="text-white underline decoration-cyan-400 decoration-2 underline-offset-4">
                      &quot;{link.suggested_anchor_text}&quot;
                    </strong>
                  </div>

                  <p className="text-[11px] text-slate-400">{link.reason}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
