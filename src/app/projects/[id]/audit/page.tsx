import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProjectNav from '@/components/ProjectNav';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  ExternalLink,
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

  // Fetch audit issues
  const { data: issues } = await supabase
    .from('audit_issues')
    .select('*, pages(url, title)')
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
          <h2 className="text-2xl font-bold text-white tracking-tight">Module 2: Content & Technical Audit</h2>
          <p className="text-sm text-slate-400 mt-1">
            Prioritized issues found across your discovered pages, including thin content, orphan URLs, missing headings, and canonical conflicts.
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
            <p className="text-xs text-slate-400 mt-1">Orphan pages & thin content</p>
          </div>

          <div className="p-5 rounded-2xl bg-amber-950/20 border border-amber-900/40">
            <div className="flex items-center gap-2 text-amber-400 mb-1">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Medium Severity</span>
            </div>
            <p className="text-3xl font-bold text-white">{medCount}</p>
            <p className="text-xs text-slate-400 mt-1">Weak linking & canonical issues</p>
          </div>

          <div className="p-5 rounded-2xl bg-blue-950/20 border border-blue-900/40">
            <div className="flex items-center gap-2 text-blue-400 mb-1">
              <Info className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Low Severity</span>
            </div>
            <p className="text-3xl font-bold text-white">{lowCount}</p>
            <p className="text-xs text-slate-400 mt-1">Meta description improvements</p>
          </div>
        </div>

        {/* Issues List */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Audit Findings ({issues?.length || 0})
            </h3>
          </div>

          {!issues || issues.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No content problems detected!</p>
              <p className="text-xs text-slate-400 mt-1">Run an audit crawl to analyze all pages.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {issues.map((issue) => (
                <div key={issue.id} className="p-5 hover:bg-slate-800/30 transition-colors space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          issue.severity === 'high'
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                            : issue.severity === 'medium'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {issue.severity}
                      </span>
                      <h4 className="text-sm font-semibold text-white">{issue.title}</h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300">{issue.description}</p>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-cyan-300 flex items-start gap-2">
                    <span className="font-semibold text-slate-400 flex-shrink-0">Recommendation:</span>
                    <span>{issue.recommendation}</span>
                  </div>

                  {issue.pages?.url && (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span>Affected URL:</span>
                      <a
                        href={issue.pages.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-cyan-400 font-mono truncate flex items-center gap-0.5"
                      >
                        <span>{issue.pages.url}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
