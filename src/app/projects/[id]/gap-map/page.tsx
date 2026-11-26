import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import Link from 'next/link';
import { GitFork, ArrowRight, Sparkles, Target, HelpCircle } from 'lucide-react';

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
          <h2 className="text-2xl font-bold text-white tracking-tight">Content Gaps & Opportunity Engine</h2>
          <p className="text-sm text-slate-400 mt-1">
            Missing entities, subtopics, and query angles required to turn your domain into a complete, authoritative body of knowledge.
          </p>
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
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-300 uppercase tracking-wide">
                      Priority {gap.priority_score}/10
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 self-start sm:self-auto"
                  >
                    <span>Generate AI Brief</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white mb-1.5 flex items-center gap-2">
                    <Target className="w-4 h-4 text-fuchsia-400 flex-shrink-0" />
                    <span>{gap.recommended_title}</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{gap.reason}</p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>Focus Entity: <strong className="text-slate-200">{gap.topic}</strong></span>
                  </span>
                  <span>•</span>
                  <span>Status: <strong className="text-cyan-400 capitalize">{gap.status}</strong></span>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
