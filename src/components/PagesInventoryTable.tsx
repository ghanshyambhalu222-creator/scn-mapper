'use client';

import { useState } from 'react';
import { ExternalLink, Search, FileText, ArrowUpDown, Link2 } from 'lucide-react';

interface PageItem {
  id: string;
  url: string;
  title?: string;
  h1?: string;
  word_count: number;
  inbound_internal_links_count?: number;
  outbound_internal_links_count?: number;
  is_indexed?: boolean;
}

interface PagesInventoryTableProps {
  pages: PageItem[];
}

export default function PagesInventoryTable({ pages }: PagesInventoryTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'orphan' | 'thin'>('all');
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Filter pages
  const filtered = pages.filter((p) => {
    const matchesSearch =
      (p.url || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.h1 || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterType === 'orphan') {
      return (p.inbound_internal_links_count || 0) === 0;
    }
    if (filterType === 'thin') {
      return (p.word_count || 0) < 300;
    }
    return true;
  });

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const visiblePages = filtered.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-4">
      {/* Search and Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/40 p-3 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search discovered pages by keyword, URL, or heading..."
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs">
            <button
              onClick={() => {
                setFilterType('all');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                filterType === 'all' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({pages.length})
            </button>
            <button
              onClick={() => {
                setFilterType('orphan');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                filterType === 'orphan' ? 'bg-red-500/20 text-red-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Orphans ({pages.filter((p) => (p.inbound_internal_links_count || 0) === 0).length})
            </button>
            <button
              onClick={() => {
                setFilterType('thin');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                filterType === 'thin' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Thin ({pages.filter((p) => (p.word_count || 0) < 300).length})
            </button>
          </div>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-cyan-500 whitespace-nowrap"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>All pages</option>
          </select>
        </div>
      </div>

      {/* Pages Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
            <tr>
              <th className="py-3 px-4">Discovered URL</th>
              <th className="py-3 px-4">Title & Primary H1</th>
              <th className="py-3 px-3 text-center">Inbound Links</th>
              <th className="py-3 px-3 text-center">Outbound Links</th>
              <th className="py-3 px-4 text-right">Words</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-slate-300">
            {visiblePages.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  No pages match your search criteria.
                </td>
              </tr>
            ) : (
              visiblePages.map((p) => {
                const isOrphan = (p.inbound_internal_links_count || 0) === 0;
                const isThin = (p.word_count || 0) < 300;

                return (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono max-w-xs text-cyan-400">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline flex items-center gap-1.5 truncate group"
                      >
                        <span className="truncate">{p.url}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-40 group-hover:opacity-100" />
                      </a>
                    </td>
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-semibold text-white truncate">{p.title || 'No Title Found'}</div>
                      <div className="text-slate-400 text-[11px] truncate">{p.h1 || 'No H1 Heading'}</div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[11px] ${
                          isOrphan
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {p.inbound_internal_links_count || 0}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-slate-400">
                      {p.outbound_internal_links_count || 0}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      <span className={isThin ? 'text-amber-400 font-semibold' : 'text-slate-300'}>
                        {p.word_count || 0}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Pagination footer */}
        {totalPages > 1 && (
          <div className="p-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing {startIndex + 1}–{Math.min(startIndex + pageSize, filtered.length)} of {filtered.length} pages
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 hover:bg-slate-700"
              >
                Previous
              </button>
              <span className="text-slate-400">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 hover:bg-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
