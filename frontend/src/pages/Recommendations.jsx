import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  ArrowUpRight,
  ShieldCheck,
  History,
  AlertTriangle,
  XCircle,
  Truck,
  Boxes,
  Users,
  Compass,
  FileCheck2,
  RefreshCw
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { 
  getMitigationHistoryData, 
  recordMitigationDecision, 
  getSuppliersData, 
  getProductsData 
} from '../utils/riskSynthesis';

const DEFAULT_RECOMMENDATIONS = [
  {
    id: "REC-01",
    category: "SUPPLIER DIVERSIFICATION",
    title: "Shift 40% Procurement Volume to Nexis Microelectronics (SUP002)",
    target: "Global Components Ltd. (SUP001)",
    reason: "Primary supplier Global Components Ltd. exhibits elevated disruption probability (86%) driven by historical delay rate at 38% and 24-day average lead time.",
    supporting_evidence: "SHAP attribution: Supplier Delay Rate (+0.247 log-odds) & Lead Time (+0.240). Reliability is 62% vs Nexis Microelectronics at 92%.",
    expected_benefit: "Mitigates single-point-of-failure exposure, reduces average lead time from 24d to 12d, and cuts delivery variance by 75%.",
    estimated_tradeoff: "Marginal unit cost variance +3.2% ($4.80/unit) offset by eliminating $12,000/day line stoppage risk.",
    priority: "Critical",
    action_type: "procurement_split",
    parameters: {
      primarySplit: "Global Components Ltd. (60%)",
      backupSplit: "Nexis Microelectronics (40%)",
      leadTimeReduction: "12 Days",
      contractedSLA: "92% On-Time Target"
    }
  },
  {
    id: "REC-02",
    category: "INVENTORY ACTION",
    title: "Trigger Expedited Buffer Replenishment (+450 units) for Industrial Controller X1",
    target: "Industrial Controller X1 (P001) — Central Hub Chicago",
    reason: "Current on-hand inventory (420 units / 6.2 days) is insufficient against 14-day projected demand of 890 units, triggering projected stockout at Day 8.",
    supporting_evidence: "Rolling 14-day MA baseline shows 45 units/day consumption rate. Buffer deficit currently stands at -380 units below 800-unit safety threshold.",
    expected_benefit: "Pre-empts assembly line halt, raises inventory coverage to 16.5 days, and stabilizes downstream fulfillment.",
    estimated_tradeoff: "Carrying cost of ~$38/month vs estimated stockout disruption cost of $45,000.",
    priority: "Critical",
    action_type: "emergency_reorder",
    parameters: {
      reorderUnits: 450,
      targetWarehouse: "Central Hub Chicago",
      safetyStockTarget: "800 units",
      revisedCoverage: "16.5 Days"
    }
  },
  {
    id: "REC-03",
    category: "ROUTE ACTION",
    title: "Switch Critical Transit Leg SHP-8091 to Expedited Air Freight Corridor",
    target: "Shenzhen, CN → Chicago, US (SHP-8091)",
    reason: "Active Trans-Pacific maritime corridor has 82% route risk due to West Coast port congestion and typhoon storm fronts (+5.0 days delay).",
    supporting_evidence: "Maritime route delay: +5 days. Air Freight alternative operating within SLA schedule with 0 days variance across 14 departures.",
    expected_benefit: "Bypasses congested ocean choke points, shaving 5 days off critical component delivery window.",
    estimated_tradeoff: "Air freight premium of +$1.85/kg justified by preserving on-time customer OEM commitments.",
    priority: "High",
    action_type: "modal_reroute",
    parameters: {
      currentMode: "Maritime (Ocean)",
      proposedMode: "Air Freight Dedicated",
      transitDaysSaved: "5 Days",
      carrierCorridor: "East-Asia Air Corridor (Taipei/Shenzhen → Newark/Chicago)"
    }
  },
  {
    id: "REC-04",
    category: "GOVERNANCE & MONITORING",
    title: "Enforce Daily Telematics Tracking & Contractual SLA Penalties with SUP006",
    target: "Pacific Logistics & Assemblies (SUP006)",
    reason: "Historical delivery delay rate of 42% and lead time variability of ±8.0 days exceed enterprise resilience benchmarks.",
    supporting_evidence: "SLA compliance dropped below 60% for 3 consecutive months; 2 critical shipments currently flagged with >5 day delays.",
    expected_benefit: "Enforces delivery adherence, establishes binding delivery milestones, and triggers early-warning rerouting protocols.",
    estimated_tradeoff: "Administrative operational oversight; zero capital expenditure.",
    priority: "Medium",
    action_type: "sla_enforcement",
    parameters: {
      trackingCadence: "Daily automated GPS/milestone sync",
      penaltyThreshold: ">3 days delivery variance",
      auditFrequency: "Bi-weekly operational review"
    }
  }
];

export default function Recommendations({ onNavigateToAnalysis }) {
  const [recommendations] = useState(DEFAULT_RECOMMENDATIONS);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [activeTab, setActiveTab] = useState('ACTIVE'); // 'ACTIVE' or 'HISTORY'
  const [historyList, setHistoryList] = useState(() => getMitigationHistoryData());
  const [actionFeedback, setActionFeedback] = useState(null);

  useEffect(() => {
    const handleUpdate = () => {
      setHistoryList(getMitigationHistoryData());
    };
    window.addEventListener('supplysense-data-updated', handleUpdate);
    return () => window.removeEventListener('supplysense-data-updated', handleUpdate);
  }, []);

  const handleApplyMitigation = (rec) => {
    const entry = recordMitigationDecision({
      actionId: rec.id,
      title: rec.title,
      category: rec.category,
      target: rec.target,
      status: 'Applied',
      rationale: rec.reason,
      impact: rec.expected_benefit
    });

    setHistoryList(getMitigationHistoryData());
    setActionFeedback({
      type: 'success',
      title: `Mitigation Applied: ${rec.id}`,
      message: `${rec.title} has been applied to operational telemetry. State updated in active models.`,
      entry
    });
  };

  const handleRejectMitigation = (rec) => {
    const entry = recordMitigationDecision({
      actionId: rec.id,
      title: rec.title,
      category: rec.category,
      target: rec.target,
      status: 'Rejected',
      rationale: 'Rejected by Supply Chain Executive based on alternative risk trade-off assessment.',
      impact: 'No operational reallocation applied'
    });

    setHistoryList(getMitigationHistoryData());
    setActionFeedback({
      type: 'info',
      title: `Directive Rejected: ${rec.id}`,
      message: `${rec.title} marked as rejected in the audit trail.`,
      entry
    });
  };

  const filteredRecs = recommendations.filter(
    (r) => selectedCategory === 'ALL' || r.category === selectedCategory
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="human-card rounded-lg p-6 border-zinc-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Prescriptive Decision Optimization</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Resilience Directives & Actionable Mitigation Engine
          </h2>
          <p className="text-xs text-zinc-400 mt-1 font-normal">
            Derived from Random Forest disruption attribution, buffer exhaustion modeling, and multi-criteria corridor rerouting.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="inline-flex rounded bg-zinc-950 p-1 border border-zinc-800 text-xs font-mono">
            <button
              onClick={() => setActiveTab('ACTIVE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded transition-all font-semibold ${
                activeTab === 'ACTIVE'
                  ? 'bg-zinc-800 text-white font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Active Recommendations ({recommendations.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('HISTORY')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded transition-all font-semibold ${
                activeTab === 'HISTORY'
                  ? 'bg-zinc-800 text-white font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5 text-emerald-400" />
              <span>Audit History ({historyList.length})</span>
            </button>
          </div>

          {activeTab === 'ACTIVE' && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-white font-medium"
            >
              <option value="ALL">All Mitigation Categories</option>
              <option value="SUPPLIER DIVERSIFICATION">Supplier Diversification</option>
              <option value="INVENTORY ACTION">Inventory Buffer Actions</option>
              <option value="ROUTE ACTION">Route & Transit Optimization</option>
              <option value="GOVERNANCE & MONITORING">Governance & SLA Milestones</option>
            </select>
          )}
        </div>
      </div>

      {/* Confirmation Toast / Feedback Banner */}
      {actionFeedback && (
        <div className={`p-4 rounded-lg border flex items-start justify-between gap-3 animate-in fade-in duration-300 ${
          actionFeedback.type === 'success' 
            ? 'bg-emerald-950/40 border-emerald-500/50 text-white' 
            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
        }`}>
          <div className="flex items-center gap-2.5 text-xs">
            {actionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-zinc-400 flex-shrink-0" />
            )}
            <div>
              <span className="font-bold">{actionFeedback.title}: </span>
              <span>{actionFeedback.message}</span>
            </div>
          </div>
          <button
            onClick={() => setActionFeedback(null)}
            className="text-zinc-400 hover:text-white text-xs px-1 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Tab 1: Active Recommendations Grid ── */}
      {activeTab === 'ACTIVE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRecs.map((rec) => {
            const isApplied = historyList.some(h => h.action_id === rec.id && h.status === 'Applied');
            return (
              <div
                key={rec.id}
                className={`human-card rounded-lg p-6 border transition-all flex flex-col justify-between ${
                  isApplied 
                    ? 'border-emerald-500/50 bg-emerald-950/20' 
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono">
                        {rec.category}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">{rec.id}</span>
                    </div>
                    <RiskBadge level={rec.priority} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">
                      {rec.title}
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-1 flex items-center gap-1.5">
                      <span className="text-zinc-500 font-semibold uppercase">Target:</span>
                      <span className="text-zinc-200 font-bold">{rec.target}</span>
                    </div>

                    <div className="mt-3 p-3.5 rounded bg-zinc-950 border border-zinc-800 space-y-2 text-xs">
                      <p className="text-zinc-300">
                        <span className="font-semibold text-zinc-400">Root-Cause Rationale: </span> 
                        {rec.reason}
                      </p>
                      <p className="text-zinc-400 text-[11px] pt-1 border-t border-zinc-800/80">
                        <span className="font-semibold text-zinc-300">Supporting Risk Evidence: </span> 
                        {rec.supporting_evidence}
                      </p>
                      <p className="text-emerald-400 font-semibold pt-1 border-t border-zinc-800/80 font-mono text-[11px]">
                        <span className="text-zinc-400 font-sans font-normal">Expected ROI / Benefit: </span> 
                        {rec.expected_benefit}
                      </p>
                      <p className="text-amber-400/90 text-[11px] font-mono">
                        <span className="text-zinc-500 font-sans font-normal">Estimated Trade-off: </span> 
                        {rec.estimated_tradeoff}
                      </p>
                    </div>
                  </div>

                  {rec.parameters && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 font-mono">
                      {Object.entries(rec.parameters).map(([key, val]) => (
                        <div key={key} className="p-2 rounded bg-zinc-950 border border-zinc-800">
                          <span className="text-zinc-500 uppercase text-[10px]">{key.replace(/([A-Z])/g, ' $1')}:</span>
                          <div className="font-semibold text-white mt-0.5 truncate">{val}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
                  <button
                    onClick={() => onNavigateToAnalysis('SUP001', 'P001')}
                    className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-medium transition-colors"
                  >
                    <span>Inspect Target Node</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2">
                    {!isApplied && (
                      <button
                        onClick={() => handleRejectMitigation(rec)}
                        className="px-3 py-1.5 rounded text-xs text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all font-mono"
                      >
                        Reject
                      </button>
                    )}
                    <button
                      onClick={() => handleApplyMitigation(rec)}
                      className={`px-4 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 font-mono ${
                        isApplied
                          ? 'bg-emerald-500 text-black shadow-sm'
                          : 'bg-white text-black hover:bg-zinc-200 shadow-sm'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Applied to Operational State</span>
                        </>
                      ) : (
                        <>
                          <span>Apply Mitigation Plan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Tab 2: Mitigation Decision History & Audit Log ── */}
      {activeTab === 'HISTORY' && (
        <div className="human-card rounded-lg border-zinc-800 overflow-hidden">
          <div className="p-4 border-b border-zinc-800 bg-zinc-950/70 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" />
                Executive Decision Audit Trail & Applied Operational Interventions
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Timestamped log of applied, pending, and rejected supply chain resilience actions
              </p>
            </div>
            <span className="text-xs font-mono text-zinc-400">{historyList.length} Interventions Logged</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-400 uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Decision ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Target Entity</th>
                  <th className="py-3 px-4">Directive Title</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Expected Impact</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-medium">
                {historyList.map((item) => {
                  const isApp = item.status === 'Applied';
                  return (
                    <tr key={item.id} className="hover:bg-zinc-900/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-white">{item.id}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 uppercase">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-zinc-200">{item.target}</td>
                      <td className="py-3 px-4 text-zinc-300 max-w-xs">{item.title}</td>
                      <td className="py-3 px-4 font-mono">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                          isApp 
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40' 
                            : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-emerald-400 font-mono text-[11px]">{item.expected_impact}</td>
                      <td className="py-3 px-4 text-right text-zinc-500 font-mono text-[11px]">{item.applied_at}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
