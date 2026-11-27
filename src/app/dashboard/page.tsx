'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Project } from '@/types';
import {
  Layers,
  Plus,
  ExternalLink,
  Search,
  Globe,
  Clock,
  ArrowRight,
  LogOut,
  Loader2,
  AlertCircle,
  FileText,
  Network,
  CheckCircle2,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // New Project modal state
  const [showModal, setShowModal] = useState(false);
  const [newDomain, setNewDomain] = useState('geekdyno.com');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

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

  const getStatusBadge = (status: Project['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Mapped
          </span>
        );
      case 'crawling':
      case 'auditing':
      case 'mapping':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse">
            <Loader2 className="w-3 h-3 animate-spin" />
            {status.toUpperCase()}
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
            <Clock className="w-3 h-3" />
            Queued
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Layers className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">SCN Mapper</span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400 hidden sm:inline-block">
              {userEmail}
            </span>
            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Website Audits & SCN Maps
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Select an audited domain or start a new Semantic Content Network map.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 shadow-lg shadow-indigo-500/20 transition-all text-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Audit New Website</span>
          </button>
        </div>

        {/* Projects List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-3" />
            <p className="text-sm">Loading your audited websites...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-3xl p-12 text-center bg-slate-900/20 max-w-xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto mb-4 border border-indigo-500/20">
              <Globe className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">No websites mapped yet</h3>
            <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Enter your website URL (like <code className="text-cyan-400 font-mono">geekdyno.com</code>) to crawl its sitemaps and build your first dual Semantic Content Network.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Audit Your First Domain</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-slate-900/60 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-6 transition-all hover:shadow-xl hover:shadow-indigo-500/5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-slate-500">
                      {new Date(project.created_at).toLocaleDateString()}
                    </span>
                    {getStatusBadge(project.status)}
                  </div>

                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-400 flex-shrink-0 group-hover:scale-105 transition-transform">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="overflow-hidden">
                      <h3 className="text-lg font-bold text-white truncate" title={project.domain}>
                        {project.domain}
                      </h3>
                      <a
                        href={`https://${project.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-slate-400 hover:text-cyan-400 flex items-center gap-1 mt-0.5 truncate"
                      >
                        <span>Visit Site</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </div>
                  </div>

                  {/* Stats summary */}
                  <div className="grid grid-cols-2 gap-2 py-3 border-y border-slate-800/80 mb-5 text-xs text-slate-400">
                    <div>
                      <span className="block text-slate-500">Pages Crawled</span>
                      <span className="text-base font-semibold text-white">
                        {project.crawled_pages || 0}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Current Phase</span>
                      <span className="text-sm font-semibold text-cyan-400 capitalize">
                        {project.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-medium text-white text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Open SCN Project</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <Link
                      href={`/projects/${project.id}/current-map`}
                      className="py-1.5 px-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-slate-300 hover:text-white flex items-center justify-center gap-1"
                    >
                      <Network className="w-3 h-3 text-cyan-400" />
                      <span>Current SCN</span>
                    </Link>
                    <Link
                      href={`/projects/${project.id}/workspace`}
                      className="py-1.5 px-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-white flex items-center justify-center gap-1"
                    >
                      <FileText className="w-3 h-3 text-indigo-400" />
                      <span>Workspace</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Audit New Website Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-2">Audit Website & Map SCN</h3>
            <p className="text-sm text-slate-400 mb-6">
              Enter your target website. We&apos;ll automatically detect the XML sitemap, crawl all discovered pages, and construct the semantic network.
            </p>

            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-800/50 text-red-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Domain or Website URL
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="geekdyno.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-800 hover:bg-slate-800 font-semibold text-slate-300 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-3 px-4 rounded-xl font-semibold text-white bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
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
    </div>
  );
}
