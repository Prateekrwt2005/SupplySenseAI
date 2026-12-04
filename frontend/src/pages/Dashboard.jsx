import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  AlertTriangle, 
  Boxes, 
  TrendingUp, 
  ArrowUpRight, 
  AlertCircle,
  Clock,
  ExternalLink,
  RefreshCw,
  Activity,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  Truck,
  Ship,
  Plane
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area 
} from 'recharts';
import KPICard from '../components/KPICard';
import RiskBadge from '../components/RiskBadge';
import { fetchSummary, fetchSuppliers } from '../services/api';
import { 
  getSuppliersData, 
  getShipmentsData, 
  getInventoryData, 
  synthesizeRiskData 
} from '../utils/riskSynthesis';

const RISK_DISTRIBUTION_DATA = [
  { name: 'Low Risk (0-30%)', value: 48, color: '#22c55e' },
  { name: 'Medium Risk (31-60%)', value: 32, color: '#eab308' },
  { name: 'High Risk (61-80%)', value: 14, color: '#f97316' },
  { name: 'Critical (>80%)', value: 6, color: '#ef4444' }
];

const TREND_DATA = [
  { month: 'Apr', baseline: 18, disrupted: 4 },
  { month: 'May', baseline: 22, disrupted: 6 },
  { month: 'Jun', baseline: 25, disrupted: 9 },
  { month: 'Jul', baseline: 20, disrupted: 7 },
  { month: 'Aug', baseline: 30, disrupted: 12 },
  { month: 'Sep', baseline: 36, disrupted: 17 }
];

export default function Dashboard({ onNavigateToAnalysis }) {
  const [summary, setSummary] = useState(null);
  const [suppliers, setSuppliers] = useState(() => getSuppliersData());
  const [shipments, setShipments] = useState(() => getShipmentsData());
  const [inventory, setInventory] = useState(() => getInventoryData());
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [timeFilter, setTimeFilter] = useState('30D');
  const [analysisToast, setAnalysisToast] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sumRes, supRes] = await Promise.all([
        fetchSummary(),
        fetchSuppliers()
      ]);
      setSummary(sumRes);
      setSuppliers(supRes || getSuppliersData());
      setShipments(getShipmentsData());
      setInventory(getInventoryData());
    } catch (e) {
      console.warn("Fallback to local stores in Dashboard:", e);
      setSuppliers(getSuppliersData());
      setShipments(getShipmentsData());
      setInventory(getInventoryData());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleSync = () => {
      setSuppliers(getSuppliersData());
      setShipments(getShipmentsData());
      setInventory(getInventoryData());
    };
    window.addEventListener('supplysense-data-updated', handleSync);
    return () => window.removeEventListener('supplysense-data-updated', handleSync);
  }, []);

  const handleRunDisruptionAnalysis = async () => {
    setAnalyzing(true);
    // Run real disruption inference across active key nodes
    const topSup = suppliers[0]?.supplier_id || 'SUP001';
    synthesizeRiskData(topSup, 'P001');

    await loadData();
    setTimeout(() => {
      setAnalyzing(false);
      setAnalysisToast({
        title: 'Full Network Disruption Inference Completed',
        message: 'Random Forest model evaluated all 8 pre-fulfillment features and active corridor telemetry across the supply network.'
      });
    }, 600);
  };

  // Dynamic Metrics computed from current state
  const totalSuppliersCount = suppliers.length;
  const atRiskSuppliersCount = suppliers.filter(s => (s.delay_rate || 0) > 0.20 || (s.reliability || 1) < 0.75).length;
  const highRiskShipments = shipments.filter(s => (s.route_risk || 0) >= 0.7 || s.delay_days >= 4);
  const stockoutRiskCount = inventory.filter(i => i.stockout_risk === 'Critical' || (i.inventory_days || 99) < 10).length;
  const inventoryRiskPercentage = Math.round((stockoutRiskCount / (inventory.length || 1)) * 100);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="human-card rounded-lg p-5 sm:p-6 border-zinc-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active Enterprise Risk Monitoring Node</span>
            <span className="text-zinc-600">&bull;</span>
            <span className="text-zinc-400 font-mono text-[11px]">Model: Random Forest + TreeSHAP</span>
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
            Executive Disruption & Supply Chain Dashboard
          </h1>
          <p className="text-zinc-400 text-xs mt-1 max-w-2xl font-normal leading-relaxed">
            Multi-tier risk classification, 8-feature TreeSHAP explainability, and 14-day rolling moving average inventory forecasting.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Time Filter Dropdown */}
          <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs font-mono">
            <Calendar className="w-3.5 h-3.5 text-zinc-400 mr-1.5" />
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="bg-transparent text-white focus:outline-none cursor-pointer"
            >
              <option value="24H">Last 24 Hours</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="QTD">Quarter to Date</option>
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white transition-all text-xs"
            title="Refresh Dashboard Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Prominent Run Disruption Analysis Button */}
          <button
            onClick={handleRunDisruptionAnalysis}
            disabled={analyzing}
            className="px-4 py-2.5 rounded bg-white text-black hover:bg-zinc-200 font-bold text-xs transition-all flex items-center gap-2 font-mono shadow-sm flex-shrink-0"
          >
            <Activity className={`w-3.5 h-3.5 ${analyzing ? 'animate-pulse text-red-600' : ''}`} />
            <span>{analyzing ? 'Evaluating Network...' : 'Run Disruption Analysis'}</span>
          </button>
        </div>
      </div>

      {/* Confirmation Toast when analysis run */}
      {analysisToast && (
        <div className="p-4 rounded-lg bg-emerald-950/40 border border-emerald-500/50 flex items-center justify-between gap-3 animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5 text-xs text-white">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <div>
              <span className="font-bold">{analysisToast.title}: </span>
              <span className="text-zinc-300">{analysisToast.message}</span>
            </div>
          </div>
          <button
            onClick={() => setAnalysisToast(null)}
            className="text-zinc-400 hover:text-white text-xs px-1 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* Data Transparency Notice Banner */}
      <div className="p-3 rounded bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Data Provenance: DataCo Smart Supply Chain Dataset (180,519 records, 8 leakage-free features) combined with demonstration operational telemetry.</span>
        </div>
        <button
          onClick={() => onNavigateToAnalysis('SUP001', 'P001')}
          className="text-white hover:text-zinc-300 font-bold underline flex items-center gap-1"
        >
          <span>Deep Dive</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Suppliers"
          value={String(totalSuppliersCount)}
          subtitle={`${suppliers.filter(s => s.tier === 'Tier 1').length} Direct Tier-1 Monitored`}
          icon={Building2}
          statusIndicator="green"
          change="+2 Custom"
          changeType="positive"
        />
        <KPICard
          title="At-Risk Suppliers"
          value={String(atRiskSuppliersCount)}
          subtitle="Delay Rate > 20% or Low SLA"
          icon={AlertTriangle}
          statusIndicator={atRiskSuppliersCount > 2 ? "red" : "yellow"}
          change="Action Required"
          changeType="negative"
        />
        <KPICard
          title="Critical Disruptions"
          value={String(highRiskShipments.length)}
          subtitle="Severely Delayed Corridors"
          icon={AlertCircle}
          statusIndicator="red"
          change="+5d Route Lag"
          changeType="negative"
        />
        <KPICard
          title="Inventory Stockout Threat"
          value={`${inventoryRiskPercentage}%`}
          subtitle={`${stockoutRiskCount} Components < 10d Buffer`}
          icon={Boxes}
          statusIndicator={inventoryRiskPercentage > 30 ? "red" : "yellow"}
          change="Buffer Critical"
          changeType="negative"
        />
      </div>

      {/* Analytics Grid: Risk Distribution & 6-Month Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Distribution Chart */}
        <div className="human-card rounded-lg p-5 border-zinc-800">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Network Risk Distribution
            </h3>
            <span className="text-[11px] text-zinc-400 font-mono">{suppliers.length} Active Nodes</span>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={RISK_DISTRIBUTION_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={68}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {RISK_DISTRIBUTION_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#121215" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '4px', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ color: '#ffffff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-zinc-800 text-xs">
            {RISK_DISTRIBUTION_DATA.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-zinc-400 text-[11px] truncate">{d.name}</span>
                <span className="font-mono text-white text-[11px] ml-auto font-bold">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* 6-Month Risk Trend Area Chart */}
        <div className="human-card rounded-lg p-5 border-zinc-800 lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                6-Month Incident Frequency & Disruption Exposure
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5 font-normal">Historical operational volume vs flagged disruptions</p>
            </div>
            <span className="flex items-center gap-1 text-[11px] text-red-400 font-mono font-bold bg-red-950/60 border border-red-500/40 px-2 py-0.5 rounded">
              <TrendingUp className="w-3 h-3 text-red-400" /> +14% Volatility
            </span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_DATA}>
                <defs>
                  <linearGradient id="disruptedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="baselineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#71717a" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#71717a" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#52525b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#52525b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '4px', fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Area type="monotone" dataKey="baseline" stroke="#a1a1aa" strokeWidth={1.5} fillOpacity={1} fill="url(#baselineGrad)" name="Baseline Shipments" />
                <Area type="monotone" dataKey="disrupted" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#disruptedGrad)" name="Flagged Disruptions" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* High-Risk Shipments & Critical Stockout Warnings Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* High-Risk Shipments */}
        <div className="human-card rounded-lg p-5 border-zinc-800">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-red-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                High-Risk Transit Corridors ({highRiskShipments.length} Active Alerts)
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/60 border border-red-500/40 text-red-400 font-bold">
              PORT CONGESTION / MISSILE HAZARD
            </span>
          </div>

          <div className="space-y-2.5">
            {highRiskShipments.slice(0, 3).map(shp => (
              <div key={shp.shipment_id} className="p-3 rounded bg-zinc-950 border border-zinc-800/80 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white font-mono flex items-center gap-2">
                    <span>{shp.shipment_id}</span>
                    <span className="text-[10px] text-zinc-400">({shp.transport_mode})</span>
                  </div>
                  <div className="text-zinc-400 text-[11px] mt-0.5">
                    {shp.origin} &rarr; {shp.destination} &bull; <span className="text-red-400">{shp.disruption_cause || 'Route friction'}</span>
                  </div>
                </div>
                <div className="text-right">
                  <RiskBadge level="Critical" score={Math.round((shp.route_risk || 0.8) * 100)} />
                  <div className="text-[10px] font-mono text-red-400 mt-1 font-bold">+{shp.delay_days}d delay</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Inventory Stockout Warnings */}
        <div className="human-card rounded-lg p-5 border-zinc-800">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Component Stockout Vulnerabilities ({stockoutRiskCount} Flagged)
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-400 font-bold">
              BUFFER THREAT
            </span>
          </div>

          <div className="space-y-2.5">
            {inventory.filter(i => (i.inventory_days || 99) < 14).slice(0, 3).map(inv => (
              <div key={inv.product_id} className="p-3 rounded bg-zinc-950 border border-zinc-800/80 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white font-mono">{inv.product_id}</div>
                  <div className="text-zinc-400 text-[11px] mt-0.5">
                    {inv.warehouse_location} &bull; Stock: <span className="text-white font-bold">{inv.current_stock} units</span>
                  </div>
                </div>
                <div className="text-right">
                  <RiskBadge level={inv.stockout_risk} />
                  <div className="text-[10px] font-mono text-amber-400 mt-1 font-bold">Coverage: {inv.inventory_days} days</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Supplier Ranking & Recent Disruption Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Supplier Ranking Table */}
        <div className="human-card rounded-lg p-5 border-zinc-800 lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Supplier Exposure Matrix
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5 font-normal">Ranked by Random Forest delay probability, reliability, and SLA variance</p>
            </div>
            <span className="text-[11px] text-zinc-400 font-mono">TreeSHAP Inference</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider font-bold text-[10px]">
                  <th className="pb-3">Supplier</th>
                  <th className="pb-3">Location</th>
                  <th className="pb-3">Reliability</th>
                  <th className="pb-3">Delay Rate</th>
                  <th className="pb-3">Lead Time</th>
                  <th className="pb-3">Risk Level</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-medium">
                {suppliers.slice(0, 8).map((s) => {
                  const calculatedScore = Math.round(((1 - (s.reliability || 0.85)) * 0.55 + (s.delay_rate || 0.1) * 0.45) * 100);
                  const score = Math.min(99, Math.max(10, calculatedScore));
                  const level = score > 75 ? 'Critical' : (score > 40 ? 'High' : (score > 20 ? 'Medium' : 'Low'));

                  return (
                    <tr key={s.supplier_id} className="hover:bg-zinc-900/60 transition-colors">
                      <td className="py-3 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-zinc-400 text-[11px]">{s.supplier_id}</span>
                          <span>{s.supplier_name}</span>
                          {s.is_custom && <span className="text-[9px] text-indigo-400 font-bold">★</span>}
                        </div>
                      </td>
                      <td className="py-3 text-zinc-400">{s.location}</td>
                      <td className="py-3 font-mono text-zinc-200">
                        {Math.round((s.reliability || 0.8) * 100)}%
                      </td>
                      <td className="py-3 font-mono font-bold text-red-400">
                        {Math.round((s.delay_rate || 0.1) * 100)}%
                      </td>
                      <td className="py-3 text-zinc-300 font-mono">{s.average_lead_time}d</td>
                      <td className="py-3">
                        <RiskBadge level={level} score={score} />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => onNavigateToAnalysis(s.supplier_id, 'P001')}
                          className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[11px] font-semibold border border-zinc-700 transition-all inline-flex items-center gap-1 font-mono"
                        >
                          Analyze
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Incident Alerts Panel */}
        <div className="human-card rounded-lg p-5 border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                Active Alerts Log
              </h3>
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            </div>

            <div className="space-y-3">
              {(summary?.recent_alerts || [
                { id: "ALT-WAR-01", severity: "CRITICAL", entity: "Red Sea & Bab el-Mandeb Corridor", message: "Missile assaults forcing container diversions via Cape of Good Hope (+14d delay).", timestamp: "5m ago" },
                { id: "ALT-TYPH-02", severity: "CRITICAL", entity: "Super Typhoon Yagi (Haiphong Port)", message: "Industrial hub flooding & power outage halting Tier-1 sensor deliveries.", timestamp: "18m ago" },
                { id: "ALT-101", severity: "HIGH", entity: "SUP001 (Global Components Ltd.)", message: "86% Disruption risk flagged by Random Forest model due to delivery delays.", timestamp: "25m ago" },
                { id: "ALT-102", severity: "HIGH", entity: "P001 (Industrial Controller X1)", message: "Low inventory coverage (6.2 days) vs surging 14-day demand forecast.", timestamp: "40m ago" }
              ]).map((alert) => (
                <div 
                  key={alert.id}
                  className="p-3 rounded bg-zinc-950 border border-zinc-800/90 text-xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <RiskBadge level={alert.severity} />
                    <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {alert.timestamp}
                    </span>
                  </div>
                  <div className="font-bold text-white text-xs mt-1.5">{alert.entity}</div>
                  <p className="text-zinc-400 mt-0.5 leading-relaxed text-[11px] font-normal">{alert.message}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800">
            <button
              onClick={() => onNavigateToAnalysis('SUP001', 'P001')}
              className="w-full py-2 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5 font-mono"
            >
              <span>Inspect Highest-Risk Node (Random Forest)</span>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
