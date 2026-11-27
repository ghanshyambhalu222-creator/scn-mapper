import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import { Workflow, Link2, Calendar, ArrowRight, ExternalLink, HelpCircle, Layers, ShieldCheck } from 'lucide-react';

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-2">
            <Workflow className="w-3.5 h-3.5" />
            <span>Module 5: Architectural Rollout &amp; Linking Blueprint</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Publishing &amp; Internal Linking Plan</h2>
          <p className="text-sm text-slate-400 mt-1">
            The operational blueprint: the exact order your team should publish missing content nodes and the specific contextual anchor texts to connect related pages.
          </p>
        </div>

        {/* Purpose of this Section Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-900/50 space-y-3">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
            <HelpCircle className="w-4 h-4" />
            <span>Purpose of this Section: How to Execute without Creating Orphan Pages</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Having a list of content gaps is only half the battle. Publishing articles in random order or without internal links leads to isolated pages that Google cannot rank. This section solves two critical execution problems:
          </p>
          <div className="grid sm:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
              <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> 1. Sequenced Publishing Roadmap
              </span>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Answers: <em>&quot;What do we write first?&quot;</em> Phase 1 publishes the foundational Pillar Hubs. Phase 2 creates supporting subtopics. Phase 3 expands into high-conversion commercial topics.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
              <span className="font-semibold text-indigo-400 flex items-center gap-1.5">
                <Link2 className="w-4 h-4" /> 2. High-Impact Internal Link Directives
              </span>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Answers: <em>&quot;How do we wire pages together?&quot;</em> Provides exact source URLs, target URLs, and semantic anchor text so link equity and search bots flow naturally between existing and new nodes.
              </p>
            </div>
          </div>
        </div>

        {/* Section 1: Sequenced Publishing Roadmap */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-bold text-white">1. Sequenced Publishing Order</h3>
            </div>
            <span className="text-xs text-slate-400">Step-by-step rollout schedule</span>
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
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-800 uppercase tracking-wide">
                        {item.phase}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white">
                      {item.content_gaps?.recommended_title || 'Content Node'}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
                      <strong className="text-slate-300">Publishing Rationale: </strong>
                      {item.rationale}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section 2: High-Impact Internal Link Recommendations */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link2 className="w-5 h-5 text-indigo-400" />
              <h3 className="text-lg font-bold text-white">2. High-Impact Internal Link Directives</h3>
            </div>
            <span className="text-xs text-slate-400">Exact anchor text &amp; placement</span>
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
                  className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 transition-colors flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {link.priority || 'High'} Priority Link
                      </span>
                      <span className="text-[11px] text-slate-400 capitalize">
                        Placement: {link.placement || 'body'}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-slate-500 text-[11px] block">Source Page (Link from):</span>
                        <a
                          href={link.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-400 hover:underline font-mono truncate flex items-center gap-1 mt-0.5"
                        >
                          <span className="truncate">{link.source_url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </div>

                      <div className="pt-1">
                        <span className="text-slate-500 text-[11px] block">Target Page (Link to):</span>
                        <a
                          href={link.target_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-300 hover:underline font-mono truncate flex items-center gap-1 mt-0.5"
                        >
                          <span className="truncate">{link.target_url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                      <span className="text-[11px] text-slate-400">Suggested Semantic Anchor Text:</span>
                      <div className="text-indigo-300 font-semibold text-xs">
                        &quot;{link.suggested_anchor_text}&quot;
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 italic border-t border-slate-800/80 pt-3">
                    Reason: {link.reason}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
