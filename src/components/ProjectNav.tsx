'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Project } from '@/types';
import {
  Layers,
  LayoutDashboard,
  Compass,
  Network,
  GitFork,
  Workflow,
  Kanban,
  ExternalLink,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useState } from 'react';

interface ProjectNavProps {
  project: Project;
}

export default function ProjectNav({ project }: ProjectNavProps) {
  const pathname = usePathname();
  const [crawling, setCrawling] = useState(false);

  const navItems = [
    { label: 'Overview', href: `/projects/${project.id}`, icon: LayoutDashboard },
    { label: 'Content Audit', href: `/projects/${project.id}/audit`, icon: Compass },
    { label: 'Current SCN Map', href: `/projects/${project.id}/current-map`, icon: Network },
    { label: 'Target Network & Gaps', href: `/projects/${project.id}/gap-map`, icon: GitFork },
    { label: 'Publishing & Linking Plan', href: `/projects/${project.id}/plan`, icon: Workflow },
    { label: 'Content Workspace', href: `/projects/${project.id}/workspace`, icon: Kanban },
  ];

  const triggerAudit = async () => {
    setCrawling(true);
    try {
      await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id }),
      });
      window.location.reload();
    } catch (e) {
      console.error(e);
      setCrawling(false);
    }
  };

  return (
    <div className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md sticky top-0 z-40">
      {/* Top Project Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <Layers className="w-5 h-5 text-cyan-400" />
          </Link>
          <div className="h-5 w-px bg-slate-800" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white tracking-tight">{project.domain}</h1>
              <a
                href={`https://${project.domain}`}
                target="_blank"
                rel="noreferrer"
                className="text-slate-500 hover:text-cyan-400"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="capitalize text-cyan-400 font-medium">Status: {project.status}</span>
              <span>•</span>
              <span>{project.crawled_pages || 0} pages discovered</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerAudit}
            disabled={crawling || ['crawling', 'auditing', 'mapping'].includes(project.status)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-all disabled:opacity-50"
          >
            {crawling || ['crawling', 'auditing', 'mapping'].includes(project.status) ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>
              {['crawling', 'auditing', 'mapping'].includes(project.status)
                ? 'Auditing...'
                : project.status === 'queued'
                ? 'Start SCN Audit'
                : 'Re-crawl Site'}
            </span>
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-1 overflow-x-auto scrollbar-none py-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-slate-800 text-cyan-400 shadow-sm border border-slate-700/80 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
