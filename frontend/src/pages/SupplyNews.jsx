import React, { useState, useEffect } from 'react';
import {
  Newspaper,
  Search,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Globe,
  Sparkles,
  Flame,
  CloudLightning,
  Anchor
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { fetchSupplyNews } from '../services/api';

const REGION_PRESETS = [
  { label: 'Global Supply Lines', query: '' },
  { label: 'Red Sea & Suez', query: 'Red Sea Suez shipping' },
  { label: 'South Africa Ports', query: 'South Africa Durban port shipping' },
  { label: 'Myanmar Trade & Border', query: 'Myanmar trade logistics border' },
  { label: 'Afghanistan Corridor', query: 'Afghanistan trade transit corridor' },
  { label: 'Taiwan Strait', query: 'Taiwan Strait shipping freight' },
  { label: 'Panama Canal', query: 'Panama Canal drought shipping' },
  { label: 'Weather & Typhoons', query: 'typhoon storm port shipping delay' }
];

export default function SupplyNews({ onNavigateToCopilot }) {
  const [articles, setArticles] = useState([]);
  const [status, setStatus] = useState('loading');
  const [fetchedAt, setFetchedAt] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRegion, setActiveRegion] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadNews = async (q = '') => {
    setLoading(true);
    const res = await fetchSupplyNews(q);
    setArticles(res.articles || []);
    setStatus(res.status || 'cached');
    setFetchedAt(res.fetched_at || new Date().toISOString());
    setLoading(false);
  };

  useEffect(() => {
    loadNews('');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveRegion(searchQuery);
    loadNews(searchQuery);
  };

  const handlePreset = (q) => {
    setSearchQuery(q);
    setActiveRegion(q);
    loadNews(q);
  };

  const filteredArticles = articles.filter(
    (a) => categoryFilter === 'ALL' || (a.category || '').toLowerCase().includes(categoryFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="human-card rounded-lg p-5 border-zinc-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">
              Daily Supply Lines News & Threat Intelligence
            </h2>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
              status === 'live'
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40'
                : 'bg-amber-950/60 text-amber-400 border-amber-500/40'
            }`}>
              {status === 'live' ? 'LIVE RSS WIRE' : 'CACHED FALLBACK'}
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time monitoring of geopolitical conflicts, severe weather, port strikes, and corridor disruptions worldwide.
          </p>
        </div>

        <button
          onClick={() => loadNews(activeRegion)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded bg-white text-black hover:bg-zinc-200 text-xs font-bold font-mono transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Refreshing Wire...' : 'Refresh Daily News'}</span>
        </button>
      </div>

      {/* Search & Region Presets */}
      <div className="human-card rounded-lg p-5 border-zinc-800 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search any country, port, or threat (e.g. South Africa, Myanmar, Afghanistan, Typhoon, Red Sea)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white font-medium"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-xs font-bold font-mono"
          >
            Search Supply Wire
          </button>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-white font-medium"
          >
            <option value="ALL">All Categories</option>
            <option value="Geopolitical">Geopolitical / Conflict</option>
            <option value="Weather">Weather & Disaster</option>
            <option value="Port">Port & Chokepoint</option>
            <option value="Logistics">Logistics & Freight</option>
          </select>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800/80">
          <span className="text-[11px] font-mono text-zinc-500 font-semibold mr-1 flex items-center gap-1">
            <Globe className="w-3 h-3" /> Quick Region:
          </span>
          {REGION_PRESETS.map((preset) => {
            const isSelected = activeRegion === preset.query;
            return (
              <button
                key={preset.label}
                onClick={() => handlePreset(preset.query)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-all ${
                  isSelected
                    ? 'bg-white text-black border-white font-bold'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:text-white hover:border-zinc-600'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* News Feed Grid */}
      {loading ? (
        <div className="human-card rounded-lg p-12 border-zinc-800 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin mx-auto" />
          <p className="text-xs text-zinc-400 font-mono">Fetching live global supply line dispatches...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="human-card rounded-lg p-10 border-zinc-800 text-center text-xs text-zinc-400 font-mono">
          No articles matched your current filter. Try clearing the category filter or searching a broader region.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredArticles.map((art) => {
            const isCrit = art.severity === 'CRITICAL';
            const isHigh = art.severity === 'HIGH';
            const Icon = (art.category || '').includes('Weather')
              ? CloudLightning
              : (art.category || '').includes('Port')
              ? Anchor
              : Flame;

            return (
              <div
                key={art.id}
                className={`human-card rounded-lg p-4 border flex flex-col justify-between transition-all ${
                  isCrit
                    ? 'border-red-500/40 bg-red-950/15'
                    : isHigh
                    ? 'border-amber-500/30 bg-amber-950/10'
                    : 'border-zinc-800'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                      <Icon className="w-3 h-3 text-zinc-400" />
                      {art.category}
                    </span>
                    <RiskBadge level={art.severity || 'MEDIUM'} />
                  </div>

                  <h3 className="text-xs font-bold text-white leading-snug">
                    {art.title}
                  </h3>

                  {art.description && (
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {art.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                    <span className="truncate max-w-[160px] text-zinc-300">{art.source}</span>
                    <span>{art.pubDate ? new Date(art.pubDate).toLocaleDateString() : 'Today'}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {art.link ? (
                      <a
                        href={art.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-300 hover:text-white"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Read Source
                      </a>
                    ) : (
                      <span className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Cached Threat
                      </span>
                    )}

                    {onNavigateToCopilot && (
                      <button
                        onClick={() => onNavigateToCopilot(`Analyze the supply chain impact of this news and suggest route/inventory mitigations: "${art.title}"`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 text-[10px] font-mono font-bold transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        Ask Copilot
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {fetchedAt && (
        <div className="text-[11px] font-mono text-zinc-500 text-right">
          Last synced: {new Date(fetchedAt).toLocaleString()}
        </div>
      )}
    </div>
  );
}
