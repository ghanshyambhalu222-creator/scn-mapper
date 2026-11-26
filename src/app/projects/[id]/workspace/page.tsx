'use client';

import { useState, useEffect, use, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import ProjectNav from '@/components/ProjectNav';
import { ContentGap, ContentBrief, Project, GapStatus } from '@/types';
import {
  Kanban,
  FileText,
  Sparkles,
  Loader2,
  X,
  CheckCircle2,
  ListOrdered,
  Link2,
} from 'lucide-react';

interface WorkspacePageProps {
  params: Promise<{ id: string }>;
}

const COLUMNS: { id: GapStatus; label: string; color: string }[] = [
  { id: 'recommended', label: 'Recommended', color: 'border-slate-800' },
  { id: 'planned', label: 'Planned', color: 'border-blue-900/50' },
  { id: 'in_progress', label: 'In Progress', color: 'border-amber-900/50' },
  { id: 'published', label: 'Published', color: 'border-indigo-900/50' },
  { id: 'completed', label: 'Completed', color: 'border-emerald-900/50' },
];

export default function WorkspacePage({ params }: WorkspacePageProps) {
  const { id } = use(params);
  const supabase = createClient();

  const [project, setProject] = useState<Project | null>(null);
  const [gaps, setGaps] = useState<ContentGap[]>([]);
  const [loading, setLoading] = useState(true);

  // Content Brief Modal State
  const [activeGap, setActiveGap] = useState<ContentGap | null>(null);
  const [brief, setBrief] = useState<ContentBrief | null>(null);
  const [loadingBrief, setLoadingBrief] = useState(false);

  const fetchProjectData = useCallback(async () => {
    const { data: proj } = await supabase.from('projects').select('*').eq('id', id).single();
    if (proj) setProject(proj);

    const { data: gapList } = await supabase
      .from('content_gaps')
      .select('*')
      .eq('project_id', id)
      .order('priority_score', { ascending: false });

    if (gapList) setGaps(gapList);
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const updateGapStatus = async (gapId: string, newStatus: GapStatus) => {
    setGaps((prev) => prev.map((g) => (g.id === gapId ? { ...g, status: newStatus } : g)));

    await supabase.from('content_gaps').update({ status: newStatus }).eq('id', gapId);
  };

  const handleOpenBrief = async (gap: ContentGap) => {
    setActiveGap(gap);
    setBrief(null);
    setLoadingBrief(true);

    try {
      const res = await fetch('/api/briefs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gapId: gap.id, projectId: id }),
      });

      const data = await res.json();
      if (res.ok && data.brief) {
        setBrief(data.brief);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBrief(false);
    }
  };

  if (!project && loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-2">
              <Kanban className="w-3.5 h-3.5" />
              <span>Module 6: Implementation Kanban & Brief Engine</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Content Strategy Workspace</h2>
            <p className="text-sm text-slate-400 mt-1">
              Track content rollout stages and click any node to generate an instant, entity-targeted content brief.
            </p>
          </div>
        </div>

        {/* Kanban Board */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
          {COLUMNS.map((col) => {
            const columnGaps = gaps.filter((g) => g.status === col.id);
            return (
              <div
                key={col.id}
                className={`bg-slate-900/50 border ${col.color} rounded-2xl p-3.5 space-y-3 min-h-[500px] flex flex-col`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    {col.label}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-[11px] font-bold text-slate-400 flex items-center justify-center">
                    {columnGaps.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {columnGaps.map((gap) => (
                    <div
                      key={gap.id}
                      className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition-all space-y-3 shadow-sm group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-800/40">
                          P{gap.priority_score}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 capitalize">
                          {gap.search_intent}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-white line-clamp-2 leading-snug">
                        {gap.recommended_title}
                      </h4>

                      <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                        <button
                          onClick={() => handleOpenBrief(gap)}
                          className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Brief</span>
                        </button>

                        <select
                          value={gap.status}
                          onChange={(e) => updateGapStatus(gap.id, e.target.value as GapStatus)}
                          className="text-[10px] bg-slate-900 text-slate-300 border border-slate-800 rounded px-1.5 py-0.5 focus:outline-none"
                        >
                          <option value="recommended">Move...</option>
                          <option value="planned">Planned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="published">Published</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Content Brief Generator Modal */}
      {activeGap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative my-8">
            <button
              onClick={() => setActiveGap(null)}
              className="absolute top-6 right-6 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pr-10">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest block mb-1">
                AI Semantic Content Brief
              </span>
              <h3 className="text-xl font-bold text-white">{activeGap.recommended_title}</h3>
              <p className="text-xs text-slate-400 mt-1">Focus Topic: {activeGap.topic} • Intent: {activeGap.search_intent}</p>
            </div>

            {loadingBrief ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
                <p className="text-sm font-medium text-slate-300">
                  Synthesizing entity hierarchy and outline with Gemini AI...
                </p>
              </div>
            ) : brief ? (
              <div className="space-y-6 text-sm">
                {/* Meta details */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-500 block">Suggested Slug</span>
                    <span className="font-mono text-cyan-400 truncate block">/{brief.slug}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Target Word Count</span>
                    <span className="font-bold text-white">{brief.target_word_count} words</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Target Entities</span>
                    <span className="font-semibold text-slate-200">{brief.target_entities?.length || 0} entities</span>
                  </div>
                </div>

                {/* Target Entities */}
                {brief.target_entities?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Core Entities to Cover
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {brief.target_entities.map((ent, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800/40 text-indigo-300 text-xs font-medium"
                        >
                          {ent}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Heading Hierarchy Outline */}
                {brief.outline?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <ListOrdered className="w-3.5 h-3.5 text-cyan-400" />
                      <span>H2 & H3 Heading Outline</span>
                    </h4>
                    <div className="space-y-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
                      {brief.outline.map((item, idx) => (
                        <div key={idx} className={item.level === 'h3' ? 'ml-6' : ''}>
                          <h5 className="font-bold text-white text-xs flex items-center gap-2">
                            <span className="text-[10px] font-mono text-cyan-400 uppercase px-1 py-0.5 rounded bg-slate-900 border border-slate-800">
                              {item.level}
                            </span>
                            <span>{item.heading}</span>
                          </h5>
                          {item.key_points?.length > 0 && (
                            <ul className="mt-1 list-disc list-inside text-[11px] text-slate-400 space-y-0.5">
                              {item.key_points.map((pt, pIdx) => (
                                <li key={pIdx}>{pt}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Internal Links Instructions */}
                {brief.internal_links_to_add?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Internal Links to Include in this Post</span>
                    </h4>
                    <div className="space-y-2">
                      {brief.internal_links_to_add.map((l, lIdx) => (
                        <div key={lIdx} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                          <p className="text-slate-300 font-mono text-[11px] truncate mb-1">Target: {l.target_url}</p>
                          <p className="text-slate-400">Anchor: <strong className="text-cyan-400">&quot;{l.anchor_text}&quot;</strong></p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-red-400">Failed to load content brief.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
