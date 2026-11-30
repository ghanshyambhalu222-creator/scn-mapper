'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Project, ProjectStatus } from '@/types';
import {
  Loader2,
  CheckCircle2,
  Compass,
  FileSearch,
  Network,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface CrawlProgressTrackerProps {
  project: Project;
}

export default function CrawlProgressTracker({ project }: CrawlProgressTrackerProps) {
  const router = useRouter();
  const [currentStatus, setCurrentStatus] = useState<ProjectStatus>(project.status);
  const [crawledPagesCount, setCrawledPagesCount] = useState<number>(project.crawled_pages || 0);
  const [isRetrying, setIsRetrying] = useState(false);
  const triggerAttempted = useRef(false);

  const isWorking = ['queued', 'crawling', 'auditing', 'mapping'].includes(currentStatus);

  // Auto-trigger crawl if in queued status
  useEffect(() => {
    if (project.status === 'queued' && !triggerAttempted.current) {
      triggerAttempted.current = true;
      fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id }),
      })
        .then((res) => {
          if (res.ok) {
            setCurrentStatus('crawling');
          }
        })
        .catch((err) => {
          console.error('[Tracker] Auto crawl trigger failed:', err);
        });
    }
  }, [project.id, project.status]);

  // Poll for status updates while working
  useEffect(() => {
    if (!isWorking) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/projects');
        if (res.ok) {
          const data = await res.json();
          const found = (data.projects || []).find((p: Project) => p.id === project.id);
          if (found) {
            setCurrentStatus(found.status);
            setCrawledPagesCount(found.crawled_pages || 0);

            if (found.status === 'completed') {
              clearInterval(interval);
              // Auto refresh to load full data
              window.location.reload();
            }
          }
        }
      } catch (err) {
        console.error('[Tracker] Polling error:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isWorking, project.id]);

  if (!isWorking && currentStatus !== 'failed') {
    return null;
  }

  const steps = [
    {
      id: 'crawling',
      label: 'Sitemap Discovery & Page Crawling',
      description: crawledPagesCount > 0 ? `Scraped ${crawledPagesCount} pages so far...` : 'Detecting XML sitemaps and discovering URLs...',
      icon: FileSearch,
      activeStatuses: ['queued', 'crawling'],
      completedStatuses: ['auditing', 'mapping', 'completed'],
    },
    {
      id: 'auditing',
      label: 'Content, Heading & Link Quality Audit',
      description: 'Analyzing thin content, orphan nodes, missing H1s, and internal links...',
      icon: Compass,
      activeStatuses: ['auditing'],
      completedStatuses: ['mapping', 'completed'],
    },
    {
      id: 'mapping',
      label: 'Gemini AI Semantic Mapping & Gap Engine',
      description: 'Clustering knowledge entities, finding content gaps, and sequencing roadmap...',
      icon: Sparkles,
      activeStatuses: ['mapping'],
      completedStatuses: ['completed'],
    },
  ];

  const handleManualRetry = async () => {
    setIsRetrying(true);
    try {
      await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id }),
      });
      setCurrentStatus('crawling');
    } catch (err) {
      console.error(err);
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-950 border border-indigo-500/30 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-semibold mb-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            <span>Audit in Progress for {project.domain}</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Building Your Semantic Content Network
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sit back — our engine is crawling sitemaps, extracting internal links, and generating your semantic graph. This takes 20–45 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={async () => {
              try {
                await fetch('/api/projects', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ projectId: project.id, action: 'stop' }),
                });
                setCurrentStatus('failed');
              } catch (e) {
                console.error(e);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold border border-rose-500/40 transition-colors whitespace-nowrap"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Stop Audit</span>
          </button>

          <button
            onClick={handleManualRetry}
            disabled={isRetrying}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
            <span>Force Re-start</span>
          </button>
        </div>
      </div>

      {/* Animated 3-Step Live Timeline */}
      <div className="grid sm:grid-cols-3 gap-4">
        {steps.map((s, idx) => {
          const isDone = s.completedStatuses.includes(currentStatus);
          const isCurrent = s.activeStatuses.includes(currentStatus);
          const Icon = s.icon;

          return (
            <div
              key={s.id}
              className={`p-4 rounded-2xl border transition-all ${
                isDone
                  ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                  : isCurrent
                  ? 'bg-cyan-950/30 border-cyan-500/50 text-white shadow-lg shadow-cyan-950/50 ring-1 ring-cyan-500/30'
                  : 'bg-slate-900/40 border-slate-800/60 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono font-semibold tracking-wider uppercase opacity-75">
                  Step 0{idx + 1}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-700" />
                )}
              </div>

              <div className="flex items-center gap-2 mb-1.5">
                <Icon className={`w-4 h-4 flex-shrink-0 ${isCurrent ? 'text-cyan-400' : isDone ? 'text-emerald-400' : 'text-slate-500'}`} />
                <h4 className="text-xs font-bold leading-tight truncate">{s.label}</h4>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-400">{s.description}</p>
            </div>
          );
        })}
      </div>

      {currentStatus === 'failed' && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/50 flex items-center justify-between text-xs text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>The crawl encountered an issue. Click &quot;Force Re-start&quot; to try again.</span>
          </div>
          <button
            onClick={handleManualRetry}
            className="px-3 py-1 rounded-lg bg-red-800 text-white font-semibold text-xs hover:bg-red-700"
          >
            Retry Now
          </button>
        </div>
      )}
    </div>
  );
}
