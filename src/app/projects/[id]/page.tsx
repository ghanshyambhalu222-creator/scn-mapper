import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import Link from 'next/link';
import {
  FileText,
  AlertTriangle,
  Network,
  GitFork,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectOverviewPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch project
  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) {
    notFound();
  }

  // Fetch quick stats
  const { count: pagesCount } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id);

  const { count: issuesCount } = await supabase
    .from('audit_issues')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id);

  const { count: clustersCount } = await supabase
    .from('topic_clusters')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id);

  const { count: gapsCount } = await supabase
    .from('content_gaps')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id);

  // Fetch recent discovered pages
  const { data: recentPages } = await supabase
    .from('pages')
    .select('id, url, title, h1, word_count')
    .eq('project_id', id)
    .order('created_at', { ascending: false })
    .limit(8);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ProjectNav project={project} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Status Callout if still queued */}
        {project.status === 'queued' && (
          <div className="p-6 rounded-2xl bg-indigo-950/40 border border-indigo-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white mb-1">Crawl Audit Queued for {project.domain}</h2>
              <p className="text-sm text-slate-300">
                Click &quot;Start SCN Audit&quot; at the top right to discover all sitemap URLs and map your topical clusters.
              </p>
            </div>
            <form action="/api/crawl" method="POST">
              <input type="hidden" name="projectId" value={project.id} />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-xs shadow-md"
              >
                Start Cloud Audit
              </button>
            </form>
          </div>
        )}

        {/* 4 Core Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">Pages Crawled</span>
              <FileText className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-3xl font-extrabold text-white">{pagesCount || 0}</p>
            <p className="text-xs text-slate-500 mt-1">Discovered from XML sitemaps</p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">Content Audit Issues</span>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-3xl font-extrabold text-white">{issuesCount || 0}</p>
            <Link
              href={`/projects/${project.id}/audit`}
              className="text-xs text-amber-400 hover:underline flex items-center gap-1 mt-1"
            >
              <span>View audit report</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">Topic Clusters</span>
              <Network className="w-4 h-4 text-indigo-400" />
            </div>
            <p className="text-3xl font-extrabold text-white">{clustersCount || 0}</p>
            <Link
              href={`/projects/${project.id}/current-map`}
              className="text-xs text-indigo-400 hover:underline flex items-center gap-1 mt-1"
            >
              <span>Explore Current SCN</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">Content Gaps Identified</span>
              <GitFork className="w-4 h-4 text-fuchsia-400" />
            </div>
            <p className="text-3xl font-extrabold text-white">{gapsCount || 0}</p>
            <Link
              href={`/projects/${project.id}/gap-map`}
              className="text-xs text-fuchsia-400 hover:underline flex items-center gap-1 mt-1"
            >
              <span>View Recommended Target</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Dual Network Overview Banner */}
        <div className="p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-indigo-950/40 border border-slate-800 relative overflow-hidden">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Semantic Content Network Methodology</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Compare Current Coverage vs. Recommended Authority
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your website&apos;s Topical Authority depends on establishing clear relationships between entities. 
              Review the Current Network to find orphan nodes, then execute the Recommended Network to fill missing query intents.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={`/projects/${project.id}/current-map`}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 flex items-center gap-1.5 transition-colors"
              >
                <Network className="w-3.5 h-3.5 text-cyan-400" />
                <span>Open Current SCN Map</span>
              </Link>
              <Link
                href={`/projects/${project.id}/gap-map`}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-all shadow-md"
              >
                <GitFork className="w-3.5 h-3.5" />
                <span>Open Target Gap Engine</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Crawled Pages Inventory Preview */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Discovered Pages Inventory</h3>
            <span className="text-xs text-slate-400">Sample of discovered URLs</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">URL</th>
                  <th className="py-3 px-4">Page Title & H1</th>
                  <th className="py-3 px-4 text-right">Words</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {!recentPages || recentPages.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      No pages crawled yet. Run the audit to populate.
                    </td>
                  </tr>
                ) : (
                  recentPages.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono max-w-xs truncate text-cyan-400">
                        <a href={p.url} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                          <span className="truncate">{p.url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-60" />
                        </a>
                      </td>
                      <td className="py-3 px-4 max-w-md truncate">
                        <div className="font-semibold text-white truncate">{p.title || 'No Title'}</div>
                        <div className="text-slate-400 text-[11px] truncate">{p.h1 || 'No H1'}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{p.word_count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
