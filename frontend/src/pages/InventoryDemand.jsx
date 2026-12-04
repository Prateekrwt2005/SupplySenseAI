import React, { useState, useEffect } from 'react';
import { 
  Boxes, 
  ShieldAlert, 
  RefreshCw, 
  Plus, 
  X, 
  CheckCircle2, 
  ArrowUpRight, 
  TrendingUp, 
  PackageCheck,
  AlertTriangle,
  Layers,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  Line, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ReferenceLine,
  Legend
} from 'recharts';
import RiskBadge from '../components/RiskBadge';
import { fetchInventory, fetchProducts, fetchForecast, createProduct } from '../services/api';
import { 
  getInventoryData, 
  getProductsData, 
  generateRollingForecast, 
  triggerInventoryReplenishment 
} from '../utils/riskSynthesis';

export default function InventoryDemand({ onNavigateToAnalysis }) {
  const [products, setProducts] = useState(() => getProductsData());
  const [inventoryList, setInventoryList] = useState(() => getInventoryData());
  const [selectedProductId, setSelectedProductId] = useState('P001');
  const [forecastHorizon, setForecastHorizon] = useState(14);
  const [forecastData, setForecastData] = useState(() => generateRollingForecast('P001', 14));
  const [loading, setLoading] = useState(false);

  // New Product Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newProduct, setNewProduct] = useState({
    product_name: '',
    category: 'Sensors',
    criticality: 'High',
    unit_cost: 120,
    lead_time_days: 14,
    daily_consumption_rate: 50,
    initial_stock: 450,
    safety_stock: 600,
    primary_supplier_id: 'SUP001',
    backup_supplier_id: 'SUP002'
  });

  // Mitigation Order Trigger Modal
  const [showMitigationModal, setShowMitigationModal] = useState(false);
  const [mitigationUnits, setMitigationUnits] = useState(450);
  const [mitigationFeedback, setMitigationFeedback] = useState(null);

  const loadData = async () => {
    try {
      const [pData, iData] = await Promise.all([
        fetchProducts(),
        fetchInventory()
      ]);
      if (pData?.length) setProducts(pData);
      if (iData?.length) setInventoryList(iData);
    } catch (e) {
      setProducts(getProductsData());
      setInventoryList(getInventoryData());
    }
  };

  useEffect(() => {
    loadData();

    const handleSync = () => {
      setProducts(getProductsData());
      setInventoryList(getInventoryData());
    };
    window.addEventListener('supplysense-data-updated', handleSync);
    return () => window.removeEventListener('supplysense-data-updated', handleSync);
  }, []);

  useEffect(() => {
    async function loadForecast() {
      setLoading(true);
      const data = await fetchForecast(selectedProductId, forecastHorizon);
      setForecastData(data || generateRollingForecast(selectedProductId, forecastHorizon));
      setLoading(false);
    }
    loadForecast();
  }, [selectedProductId, forecastHorizon]);

  const handleAddProductSubmit = async (e) => {
    e.preventDefault();
    if (!newProduct.product_name.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await createProduct(newProduct);
      if (res && res.product) {
        setProducts(getProductsData());
        setInventoryList(getInventoryData());
        setSelectedProductId(res.product.product_id);
      }
      setShowAddModal(false);
      setNewProduct({
        product_name: '',
        category: 'Sensors',
        criticality: 'High',
        unit_cost: 120,
        lead_time_days: 14,
        daily_consumption_rate: 50,
        initial_stock: 450,
        safety_stock: 600,
        primary_supplier_id: 'SUP001',
        backup_supplier_id: 'SUP002'
      });
    } catch (err) {
      console.error('Failed to create product:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteReplenishment = (e) => {
    e.preventDefault();
    const updated = triggerInventoryReplenishment(selectedProductId, Number(mitigationUnits));
    setInventoryList(getInventoryData());
    setForecastData(generateRollingForecast(selectedProductId, forecastHorizon));
    setShowMitigationModal(false);
    setMitigationFeedback({
      units: mitigationUnits,
      product: selectedProd.product_name,
      newStock: updated?.current_stock || 870,
      newDays: updated?.inventory_days || 19.3
    });
  };

  const currentInv = inventoryList.find((i) => i.product_id === selectedProductId) || {
    current_stock: 420,
    safety_stock: 800,
    inventory_days: 9.3,
    stockout_risk: 'Critical',
    warehouse_location: 'Central Hub Chicago'
  };

  const selectedProd = products.find((p) => p.product_id === selectedProductId) || {
    product_name: 'Industrial Controller X1',
    category: 'Control Systems',
    criticality: 'Critical'
  };

  const reorderQtyRecommended = Math.max(
    300, 
    Math.round(((currentInv.safety_stock || 800) * 1.25) - (currentInv.current_stock || 420))
  );

  // Combined historical actual + forecast chart data
  const chartData = [];
  if (forecastData) {
    (forecastData.historical_data || []).forEach((h) => {
      chartData.push({
        date: h.date.slice(5),
        historicalDemand: h.demand,
        forecastDemand: null,
        projectedStock: null,
        safetyStock: currentInv.safety_stock || 800
      });
    });
    (forecastData.forecast || []).forEach((f) => {
      chartData.push({
        date: f.date.slice(5),
        historicalDemand: null,
        forecastDemand: f.forecast_demand,
        projectedStock: f.projected_inventory,
        safetyStock: currentInv.safety_stock || 800,
        upperBound: f.upper_bound,
        lowerBound: f.lower_bound
      });
    });
  }

  return (
    <div className="space-y-6">
      {/* Product Selector Bar */}
      <div className="human-card rounded-lg p-5 border-zinc-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Boxes className="w-3.5 h-3.5 text-emerald-400" />
            <span>Inventory Depletion & 14-Day Rolling MA Forecast</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Demand Intelligence & Safety Stock Modeling</h2>
          <p className="text-xs text-zinc-400 mt-0.5 font-normal">Validated baseline forecasting on daily consumption metrics (DataCo MAE: 56.24)</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Add Product Line Button */}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white text-black hover:bg-zinc-200 text-xs font-bold transition-all font-mono"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product Line
          </button>

          {/* Product Select */}
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="bg-zinc-950 border border-zinc-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white font-medium"
          >
            {products.map((p) => (
              <option key={p.product_id} value={p.product_id}>
                {p.product_id} — {p.product_name}
              </option>
            ))}
          </select>

          {/* Horizon Toggle */}
          <div className="flex bg-zinc-950 border border-zinc-800 rounded p-0.5 text-xs font-mono">
            {[7, 14, 30].map((h) => (
              <button
                key={h}
                onClick={() => setForecastHorizon(h)}
                className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                  forecastHorizon === h
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {h}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Confirmation Toast after mitigation triggered */}
      {mitigationFeedback && (
        <div className="p-4 rounded-lg bg-emerald-950/40 border border-emerald-500/50 flex items-center justify-between gap-3 animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5 text-xs text-white">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <div>
              <span className="font-bold">Replenishment Order Authorized: </span>
              <span>Added +{mitigationFeedback.units} units of {mitigationFeedback.product}. New On-Hand: {mitigationFeedback.newStock} units ({mitigationFeedback.newDays} days buffer coverage).</span>
            </div>
          </div>
          <button
            onClick={() => setMitigationFeedback(null)}
            className="text-zinc-400 hover:text-white text-xs px-1 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Highlight Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Current Stock */}
        <div className="human-card rounded-lg p-4 border-zinc-800 border-l-2 border-l-zinc-500">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">Current On-Hand Stock</span>
          <div className="text-2xl font-extrabold text-white mt-1 font-mono">
            {currentInv.current_stock?.toLocaleString()} <span className="text-xs font-normal text-zinc-400">units</span>
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 font-mono">{currentInv.warehouse_location}</div>
        </div>

        {/* 2. Safety Stock Target */}
        <div className="human-card rounded-lg p-4 border-zinc-800 border-l-2 border-l-zinc-500">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">Safety Stock Target</span>
          <div className="text-2xl font-extrabold text-zinc-300 mt-1 font-mono">
            {currentInv.safety_stock?.toLocaleString() || 800} <span className="text-xs font-normal text-zinc-400">units</span>
          </div>
          <div className="text-[11px] text-red-400 mt-1 font-mono font-bold">
            Deficit: -{Math.max(0, (currentInv.safety_stock || 800) - (currentInv.current_stock || 420))} units
          </div>
        </div>

        {/* 3. Inventory Coverage */}
        <div className="human-card rounded-lg p-4 border-zinc-800 border-l-2 border-l-amber-500">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">Inventory Coverage</span>
          <div className="text-2xl font-extrabold text-amber-400 mt-1 font-mono">
            {currentInv.inventory_days} <span className="text-xs font-normal text-zinc-400">days</span>
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Recommended SLA: 21 days</div>
        </div>

        {/* 4. Stockout Threat & Exhaustion Day */}
        <div className="human-card rounded-lg p-4 border-zinc-800 border-l-2 border-l-red-500">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">Stockout Threat & Depletion</span>
          <div className="mt-2 flex items-center justify-between">
            <RiskBadge level={currentInv.stockout_risk} />
            <span className="text-xs font-mono font-bold text-red-400">
              {forecastData?.stockout_predicted ? `Day ${forecastData?.estimated_stockout_day}` : 'Adequate'}
            </span>
          </div>
          <div className="text-[11px] text-zinc-400 mt-2 font-mono">
            Reorder Qty: <span className="text-emerald-400 font-bold">+{reorderQtyRecommended} units</span>
          </div>
        </div>
      </div>

      {/* Stockout Warning Banner & Trigger Mitigation Engine */}
      <div className={`human-card rounded-lg p-4 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        currentInv.stockout_risk === 'Critical' 
          ? 'border-red-500/40 bg-red-950/40' 
          : 'border-zinc-800 bg-zinc-950/60'
      }`}>
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0" />
          <div>
            <div className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
              <span>Inventory Buffer Directives &mdash; {selectedProd.product_name}</span>
              <RiskBadge level={currentInv.stockout_risk} />
            </div>
            <p className="text-xs text-zinc-300 mt-0.5 font-normal">
              {forecastData?.stockout_predicted
                ? `On-hand inventory (${currentInv.current_stock} units) exhausts at Day ${forecastData?.estimated_stockout_day} under surging ${forecastHorizon}-day demand (${forecastData?.total_projected_demand} units).`
                : `Current stock covers ${forecastHorizon}-day projected consumption (${forecastData?.total_projected_demand} units) with positive buffer cushion.`
              }
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            onClick={() => setShowMitigationModal(true)}
            className="px-4 py-2 rounded bg-white text-black hover:bg-zinc-200 font-bold text-xs transition-all font-mono shadow-sm flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>Trigger Replenishment Order</span>
          </button>
          <button
            onClick={() => onNavigateToAnalysis('SUP001', selectedProductId)}
            className="px-3 py-2 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-300 text-xs font-semibold transition-all font-mono"
          >
            Analyze Supplier
          </button>
        </div>
      </div>

      {/* Main Forecasting Composed Chart */}
      <div className="human-card rounded-lg p-6 border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-3 border-b border-zinc-800">
          <div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase font-bold tracking-wider">
              Time-Series Model: 14-Day Rolling Moving Average (MAE: 56.24)
            </div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mt-0.5">
              Historical Consumption vs. {forecastHorizon}-Day Projected Demand & Depletion
            </h3>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
            Validated Research Baseline
          </span>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f293d" />
              <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="demand" stroke="#64748b" tick={{ fontSize: 10 }} label={{ value: 'Daily Demand', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }} />
              <YAxis yAxisId="stock" orientation="right" stroke="#64748b" tick={{ fontSize: 10 }} label={{ value: 'Projected Stock', angle: 90, position: 'insideRight', fill: '#64748b', fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', borderColor: '#252f44', borderRadius: '6px', fontSize: '11px', fontFamily: 'monospace' }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              
              {/* Safety stock threshold reference */}
              <ReferenceLine yAxisId="stock" y={currentInv.safety_stock || 800} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Safety Threshold', fill: '#ef4444', fontSize: 10 }} />

              {/* Historical actual demand (bars) */}
              <Bar yAxisId="demand" dataKey="historicalDemand" fill="#3b82f6" name="Historical Demand (Actuals)" />

              {/* Forecast demand (line) */}
              <Line yAxisId="demand" type="monotone" dataKey="forecastDemand" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name={`Projected Demand (${forecastHorizon}D Horizon)`} />

              {/* Projected inventory depletion (line) */}
              <Line yAxisId="stock" type="monotone" dataKey="projectedStock" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} name="Projected On-Hand Stock" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Chart Explanatory Legend & Data Transparency */}
        <div className="mt-4 pt-3 border-t border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-zinc-400 font-mono">
          <div>
            <span className="text-blue-400 font-bold">&bull; Blue Bars:</span> Historical actual consumption across preceding 14-day window.
          </div>
          <div>
            <span className="text-amber-400 font-bold">&bull; Amber Curve:</span> Validated 14-day rolling moving average demand projection.
          </div>
          <div>
            <span className="text-emerald-400 font-bold">&bull; Green Curve:</span> Warehouse stock depletion trajectory toward exhaustion.
          </div>
        </div>
      </div>

      {/* ── Mitigation Replenishment Modal ── */}
      {showMitigationModal && (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4">
          <div className="human-card rounded-lg p-6 border-zinc-700 max-w-md w-full space-y-4 bg-[#11141c] shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  Trigger Emergency Replenishment Order
                </h3>
              </div>
              <button
                onClick={() => setShowMitigationModal(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteReplenishment} className="space-y-4 text-xs">
              <div className="p-3 rounded bg-zinc-950 border border-zinc-800 space-y-1.5 font-mono">
                <div className="flex justify-between text-zinc-400">
                  <span>Target Component:</span>
                  <span className="text-white font-bold">{selectedProd.product_name} ({selectedProductId})</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Current On-Hand Stock:</span>
                  <span className="text-white font-bold">{currentInv.current_stock} units</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Safety Target:</span>
                  <span className="text-zinc-300">{currentInv.safety_stock} units</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Target Warehouse:</span>
                  <span className="text-zinc-300">{currentInv.warehouse_location}</span>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-mono text-[11px]">
                  Authorize Replenishment Order Quantity (Units)
                </label>
                <input
                  type="number"
                  min="100"
                  step="50"
                  max="5000"
                  value={mitigationUnits}
                  onChange={(e) => setMitigationUnits(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-white focus:outline-none focus:border-white font-mono text-sm font-bold"
                />
                <span className="text-[11px] text-zinc-500 font-mono mt-1 block">
                  Recommended order: +{reorderQtyRecommended} units to bridge projected demand gap.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowMitigationModal(false)}
                  className="px-4 py-1.5 rounded border border-zinc-700 text-zinc-300 hover:text-white font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-bold font-mono transition-colors shadow-sm"
                >
                  Authorize Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Product Line Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4">
          <div className="human-card rounded-lg p-6 border-zinc-700 max-w-md w-full space-y-4 bg-[#11141c] shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Register New Product Line
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProductSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1 font-mono text-[11px]">Product / Component Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Telematics Gateway Unit"
                  value={newProduct.product_name}
                  onChange={(e) => setNewProduct({ ...newProduct, product_name: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-white focus:outline-none focus:border-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono text-[11px]">Category</label>
                  <input
                    type="text"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-white focus:outline-none focus:border-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono text-[11px]">Criticality</label>
                  <select
                    value={newProduct.criticality}
                    onChange={(e) => setNewProduct({ ...newProduct, criticality: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-white focus:outline-none focus:border-white font-medium"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono text-[11px]">Initial Stock (Units)</label>
                  <input
                    type="number"
                    min="50"
                    value={newProduct.initial_stock}
                    onChange={(e) => setNewProduct({ ...newProduct, initial_stock: Number(e.target.value) })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-white focus:outline-none focus:border-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono text-[11px]">Safety Stock Target</label>
                  <input
                    type="number"
                    min="50"
                    value={newProduct.safety_stock}
                    onChange={(e) => setNewProduct({ ...newProduct, safety_stock: Number(e.target.value) })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-white focus:outline-none focus:border-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-1.5 rounded border border-zinc-700 text-zinc-300 hover:text-white font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded bg-white text-black hover:bg-zinc-200 font-bold font-mono transition-colors shadow-sm"
                >
                  {isSubmitting ? 'Registering...' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
