import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import Link from 'next/link';
import { GitFork, ArrowRight, Sparkles, Target, HelpCircle, CheckCircle2, AlertOctagon, Layers } from 'lucide-react';

interface GapMapPageProps {
  params: Promise<{ id: string }>;
}

export default async function GapMapPage({ params }: GapMapPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) notFound();

  // Fetch content gaps
  const { data: gaps } = await supabase
    .from('content_gaps')
    .select('*')
    .eq('project_id', id)
    .order('priority_score', { ascending: false });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 text-xs font-semibold mb-2">
            <GitFork className="w-3.5 h-3.5" />
            <span>Module 4: Recommended Target Semantic Network</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Content Gaps &amp; Opportunity Engine</h2>
          <p className="text-sm text-slate-400 mt-1">
            Discover the missing entities, subtopics, and search query angles required to turn your domain into an unquestioned Topical Authority.
          </p>
        </div>

        {/* Section Purpose & Core Methodology Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-fuchsia-950/30 via-slate-900 to-indigo-950/30 border border-fuchsia-900/40 space-y-3">
          <div className="flex items-center gap-2 text-fuchsia-400 font-bold text-sm">
            <HelpCircle className="w-4 h-4" />
            <span>Purpose of this Section: Semantic Completeness without Cannibalization</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            The <strong>Current SCN Map</strong> showed what your site already covers. The <strong>Target Network</strong> shows what Google expects a comprehensive website in your niche to cover.
          </p>
          <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> 1. One Intent Per Page
              </span>
              <p className="text-slate-400 text-[11px]">
                Each gap is evaluated to ensure it targets a distinct search intent, avoiding keyword cannibalization.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-semibold text-cyan-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> 2. Content Overlap vs Cannibalization
              </span>
              <p className="text-slate-400 text-[11px]">
                Related pages (e.g. &quot;What is X&quot; vs &quot;How to use X&quot;) coexist harmoniously when linked together logically.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-semibold text-fuchsia-400 flex items-center gap-1">
                <Target className="w-3.5 h-3.5" /> 3. Ready-To-Write AI Briefs
              </span>
              <p className="text-slate-400 text-[11px]">
                Every gap can be immediately converted into a structured outline and briefing document in Module 6.
              </p>
            </div>
          </div>
        </div>

        {/* Gaps List */}
        <div className="grid gap-6">
          {!gaps || gaps.length === 0 ? (
            <div className="py-16 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
              <Sparkles className="w-8 h-8 text-fuchsia-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No content gaps mapped yet.</p>
              <p className="text-xs text-slate-400 mt-1">Run an audit crawl to analyze missing search queries and entities.</p>
            </div>
          ) : (
            gaps.map((gap) => (
              <div
                key={gap.id}
                className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-fuchsia-500/40 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-300 uppercase tracking-wide">
                      Priority {gap.priority_score}/10
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
                      Action: Create New Page
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 capitalize">
                      {gap.search_intent} Intent
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-950/60 text-cyan-300 border border-cyan-800/40">
                      {gap.angle}
                    </span>
                  </div>

                  <Link
                    href={`/projects/${project.id}/workspace`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs font-semibold text-cyan-300 self-start sm:self-auto transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate AI Brief</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white mb-1.5">{gap.recommended_title}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
                    <span className="font-semibold text-slate-300">Target Entity / Topic:</span>
                    <span>{gap.topic}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-3.5 rounded-xl border border-slate-800/80">
                    <span className="font-semibold text-fuchsia-300">Why this page is necessary: </span>
                    {gap.reason}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
