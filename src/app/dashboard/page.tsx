'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Project } from '@/types';
import {
  Layers,
  Plus,
  Globe,
  ExternalLink,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Clock,
  LogOut,
  Network,
  AlertCircle,
  FileText,
  Trash2,
  RefreshCw,
  Square,
  Compass,
  AlertTriangle,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // New Project modal state
  const [showModal, setShowModal] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Delete modal state
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Action loading state (for re-run or stop)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth/login');
        return;
      }

      setUserEmail(user.email || null);
      fetchProjects();
    }

    loadUser();
  }, [router, supabase, fetchProjects]);

  // Auto-refresh projects if any are in progress
  useEffect(() => {
    const hasActiveProjects = projects.some((p) =>
      ['queued', 'crawling', 'auditing', 'mapping'].includes(p.status)
    );

    if (!hasActiveProjects) return;

    const interval = setInterval(() => {
      fetchProjects();
    }, 4000);

    return () => clearInterval(interval);
  }, [projects, fetchProjects]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: newDomain }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create project');
      }

      // Automatically kick off crawl immediately in background (Option 1)
      fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: data.project.id }),
      }).catch((err) => console.error('Auto crawl trigger error:', err));

      setShowModal(false);
      setNewDomain('');
      fetchProjects();
      router.push(`/projects/${data.project.id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error creating project';
      setCreateError(message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/projects?id=${projectToDelete.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete project');
      }

      setProjects((prev) => prev.filter((p) => p.id !== projectToDelete.id));
      setProjectToDelete(null);
    } catch (err) {
      console.error(err);
      alert('Could not delete project. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStopAudit = async (projectId: string) => {
    setActionLoadingId(projectId);
    try {
      await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, action: 'stop' }),
      });
      await fetchProjects();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRerunAudit = async (projectId: string) => {
    setActionLoadingId(projectId);
    try {
      fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      }).catch(console.error);

      // Optimistically update status
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, status: 'crawling' } : p))
      );
      router.push(`/projects/${projectId}`);
    } catch (err) {
      console.error(err);
      setActionLoadingId(null);
    }
  };

  const getStatusBadge = (status: Project['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Audit Complete
          </span>
        );
      case 'crawling':
      case 'auditing':
      case 'mapping':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-sm animate-pulse whitespace-nowrap">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-600" />
            {status.toUpperCase()}...
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-sm whitespace-nowrap">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            Cancelled / Stopped
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-sm whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Queued
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased">
      {/* Top Header */}
      <header className="border-b border-slate-200/90 bg-white/90 backdrop-blur-md sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">SCN Mapper</span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                SaaS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-slate-600 hidden md:inline-block bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              {userEmail}
            </span>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors text-xs font-semibold border border-transparent hover:border-slate-200"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Semantic Content Network Audits
            </h1>
            <p className="text-sm text-slate-500">
              Manage your domain audits, explore knowledge graphs, and discover content gaps.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-md shadow-indigo-600/20 hover:shadow-lg transition-all text-sm self-start sm:self-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Audit New Website</span>
          </button>
        </div>

        {/* Projects List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
            <p className="text-sm font-medium">Loading your audited websites...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center bg-white max-w-xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4 border border-indigo-100">
              <Globe className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No websites audited yet</h3>
            <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto leading-relaxed">
              Enter any website URL to automatically discover all sitemaps, crawl internal pages, detect content gaps, and map your Semantic Content Network.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Audit Your First Domain</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => {
              const isWorking = ['queued', 'crawling', 'auditing', 'mapping'].includes(project.status);
              const isActionLoading = actionLoadingId === project.id;

              return (
                <div
                  key={project.id}
                  className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-3xl p-6 transition-all hover:shadow-lg hover:shadow-slate-200/50 flex flex-col justify-between group relative space-y-5"
                >
                  <div className="space-y-4">
                    {/* Card Header: Date & Status */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {new Date(project.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      {getStatusBadge(project.status)}
                    </div>

                    {/* Domain & Link */}
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div className="overflow-hidden flex-1">
                        <h3 className="text-lg font-extrabold text-slate-900 truncate" title={project.domain}>
                          {project.domain}
                        </h3>
                        <a
                          href={`https://${project.domain}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-slate-500 hover:text-indigo-600 font-medium flex items-center gap-1 mt-0.5 truncate transition-colors"
                        >
                          <span className="truncate">Visit Website</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-60" />
                        </a>
                      </div>

                      {/* Delete Button */}
                      <button
                        onClick={() => setProjectToDelete(project)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Audit"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Stats summary */}
                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                      <div>
                        <span className="block text-slate-400 font-medium text-[11px]">Pages Crawled</span>
                        <span className="text-base font-extrabold text-slate-900">
                          {project.crawled_pages || 0}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400 font-medium text-[11px]">Audit Status</span>
                        <span className="text-xs font-bold text-indigo-700 capitalize">
                          {project.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Area */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {/* Primary Button */}
                    <Link
                      href={`/projects/${project.id}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 font-bold text-white text-xs flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
                    >
                      <span>Open Full SCN Report</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {/* Secondary Navigation Pill Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                      <Link
                        href={`/projects/${project.id}/current-map`}
                        className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-medium text-[11px] truncate transition-colors flex items-center justify-center gap-1"
                      >
                        <Network className="w-3 h-3 text-indigo-600 flex-shrink-0" />
                        <span className="truncate">Current SCN</span>
                      </Link>
                      <Link
                        href={`/projects/${project.id}/gap-map`}
                        className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-fuchsia-50 hover:text-fuchsia-700 text-slate-700 font-medium text-[11px] truncate transition-colors flex items-center justify-center gap-1"
                      >
                        <Layers className="w-3 h-3 text-fuchsia-600 flex-shrink-0" />
                        <span className="truncate">Gaps</span>
                      </Link>
                      <Link
                        href={`/projects/${project.id}/audit`}
                        className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-slate-700 font-medium text-[11px] truncate transition-colors flex items-center justify-center gap-1"
                      >
                        <Compass className="w-3 h-3 text-amber-600 flex-shrink-0" />
                        <span className="truncate">Audit</span>
                      </Link>
                    </div>

                    {/* Audit Controls: Stop vs Re-Run */}
                    <div className="flex items-center gap-2 pt-1">
                      {isWorking ? (
                        <button
                          onClick={() => handleStopAudit(project.id)}
                          disabled={isActionLoading}
                          className="w-full py-1.5 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop Active Audit</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleRerunAudit(project.id)}
                          disabled={isActionLoading}
                          className="w-full py-1.5 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${isActionLoading ? 'animate-spin' : ''}`} />
                          <span>Re-crawl &amp; Re-audit</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Audit New Website Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">Audit Website &amp; Map SCN</h3>
            </div>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Enter your target website. Our hybrid crawler detects sitemaps, spiders internal HTML links, runs full SEO audits, and generates your dual Semantic Content Network.
            </p>

            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Domain or Website URL
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="e.g. example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newDomain.trim()}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Starting...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Audit</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Delete Audit Report?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              Are you sure you want to delete the audit report for <strong className="text-slate-900">{projectToDelete.domain}</strong>? All crawled pages, internal linking maps, and content gap briefs will be permanently deleted.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProjectToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700 text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteProject}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Audit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
