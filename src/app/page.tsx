import Link from 'next/link';
import {
  Layers,
  Network,
  GitFork,
  ArrowRight,
  Search,
  CheckCircle,
  Sparkles,
  Compass,
  FileText,
  Workflow,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500 selection:text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              SCN Mapper
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2 rounded-lg hover:bg-slate-900 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 px-4 py-2 rounded-xl shadow-md shadow-indigo-500/20 transition-all flex items-center gap-1.5"
            >
              <span>Audit Your Site Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-28 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.25),rgba(255,255,255,0))]" />
        
        <div className="relative max-w-5xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI-Powered Semantic Content Network Architecture</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
            Map Your Website&apos;s Entire{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-fuchsia-400 bg-clip-text text-transparent">
              Semantic Content Network
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-lg sm:text-xl text-slate-300 leading-relaxed">
            Move beyond isolated blog posts. Audit your domain, extract entities, identify topical gaps,
            and generate a sequenced publishing roadmap that establishes true search engine authority.
          </p>

          {/* Quick Domain Audit Box */}
          <div className="max-w-2xl mx-auto pt-4">
            <div className="p-2 sm:p-2.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Enter your website domain (e.g. geekdyno.com)"
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
                  defaultValue="geekdyno.com"
                />
              </div>
              <Link
                href="/auth/register"
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 font-semibold text-white text-sm shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all"
              >
                <span>Generate SCN Map</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <p className="text-xs text-slate-400 mt-2.5">
              Free cloud audit • Discovers sitemaps, headings, internal links & topic clusters
            </p>
          </div>
        </div>
      </section>

      {/* The Two-Map Breakthrough */}
      <section className="py-20 border-t border-slate-800/60 bg-slate-900/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              The Dual-Network Advantage
            </h2>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Why Basic Content Calendars Fail
            </p>
            <p className="text-slate-400 text-base">
              Search engines and LLMs read your site as a cohesive graph of knowledge. SCN Mapper generates two live networks to bridge your authority gap.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Card 1: Current Network */}
            <div className="p-8 rounded-3xl bg-slate-900/80 border border-slate-800 relative overflow-hidden group hover:border-slate-700 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-6">
                <Network className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">1. Current Semantic Network</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                What your site covers right now. Uncovers orphan pages, broken entity structures, thin content nodes, and cannibalizing topic overlaps.
              </p>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>500+ page sitemap crawl & internal link inventory</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>H1–H3 heading hierarchy & keyword intent extraction</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Interactive node graph of existing topic clusters</span>
                </li>
              </ul>
            </div>

            {/* Card 2: Recommended Network */}
            <div className="p-8 rounded-3xl bg-slate-900/80 border border-indigo-500/40 relative overflow-hidden group hover:border-indigo-500/70 transition-colors shadow-2xl shadow-indigo-500/10">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6">
                <GitFork className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">2. Recommended Target Network</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                What your site SHOULD cover to dominate its niche. Provides an entity-backed expansion roadmap with internal link placement instructions.
              </p>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>AI-discovered missing entities and query relationships</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>Contextual anchor text recommendations & link placement</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>Sequenced publishing roadmap based on PageRank nodes</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Modules Breakdown */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            Engineered For SEO Professionals
          </h2>
          <p className="text-3xl font-bold tracking-tight text-white">
            6 Specialized Intelligence Modules
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Search,
              title: 'Module 1: Website Crawler',
              desc: 'Deep crawl through sitemaps and internal links. Captures titles, H1-H3s, canonicals, and index signals.',
            },
            {
              icon: Compass,
              title: 'Module 2: Content Audit',
              desc: 'Identifies thin pages, missing headings, orphan posts, and broken topical hierarchies with severity scores.',
            },
            {
              icon: Network,
              title: 'Module 3: Semantic Map',
              desc: 'AI clusters pages into entities and search intents, visualizing your current interconnected knowledge graph.',
            },
            {
              icon: Sparkles,
              title: 'Module 4: Gap Engine',
              desc: 'Surfaces missing questions and entity attributes, overlaying recommended pages onto your live network.',
            },
            {
              icon: Workflow,
              title: 'Module 5: Publishing Plan',
              desc: 'Prescribes precise internal link pairs, contextual anchors, and authority-driven publishing order.',
            },
            {
              icon: FileText,
              title: 'Module 6: Content Workspace',
              desc: 'Interactive Kanban board with one-click AI content brief generator, exportable to CSV and PDF.',
            },
          ].map((m, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-all hover:-translate-y-1"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-400 mb-4">
                <m.icon className="w-5 h-5" />
              </div>
              <h4 className="text-lg font-semibold text-white mb-2">{m.title}</h4>
              <p className="text-slate-400 text-sm leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-10 bg-slate-950 text-center text-xs text-slate-500">
        <p>© 2026 SCN Mapper. Built for SEOs and Business Owners.</p>
      </footer>
    </div>
  );
}
