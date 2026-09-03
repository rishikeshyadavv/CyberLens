import React, { useState, useEffect } from 'react';
import {
  Database, ShieldCheck, Cpu, Layers, Filter, FileText, CheckCircle2,
  AlertTriangle, Download, ArrowRight, X, ShieldAlert, Server,
  Hash, Lock, RefreshCw, Landmark, Wallet, Globe, FileSpreadsheet, Share2
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import RiskGraph3D from './RiskGraph3D';

const EF_FIELDS = [
  { key: 'data_sensitivity', label: 'Data Sensitivity', def: 0.30 },
  { key: 'internet_exposure', label: 'Internet Exposure', def: 0.25 },
  { key: 'exploit_maturity', label: 'Exploit Maturity', def: 0.20 },
  { key: 'privilege_required', label: 'Privilege Required', def: 0.10 },
  { key: 'monitoring_segmentation', label: 'Monitoring / Segmentation', def: 0.15 },
];

function formatINR(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

export default function TechnicalDrilldown({
  ingestionStatus,
  optimizationData,
  complianceData,
  ledgerData,
  riskBreakdown,
  riskData,
  onBudgetChange,
  onFairRecompute,
  isFairRecomputing = false,
}) {
  const [activeSubTab, setActiveSubTab] = useState('assets');
  const [budgetInput, setBudgetInput] = useState(10000000);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [efWeights, setEfWeights] = useState(
    Object.fromEntries(EF_FIELDS.map((f) => [f.key, f.def]))
  );
  const [investmentCurve, setInvestmentCurve] = useState([]);
  const [multiBudgetScenarios, setMultiBudgetScenarios] = useState(null);

  const assets = riskBreakdown?.asset_breakdown || [];
  const selectedControls = optimizationData?.selected_controls || [];
  const unselectedControls = optimizationData?.unselected_controls || [];

  useEffect(() => {
    // Fetch real Investment-vs-Risk-Reduction curve and multi-budget comparison
    fetch('/api/v1/optimization/investment-curve?max_budget=20000000&steps=8')
      .then((res) => res.json())
      .then((data) => setInvestmentCurve(data))
      .catch(() => {});

    fetch('/api/v1/optimization/multi-budget-compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgets: [5000000, 10000000, 20000000] })
    })
      .then((res) => res.json())
      .then((data) => setMultiBudgetScenarios(data))
      .catch(() => {});
  }, [budgetInput]);

  const setEfWeight = (key, val) => {
    const parsed = Math.min(1, Math.max(0, Number(val) || 0));
    setEfWeights((w) => ({ ...w, [key]: parsed }));
  };

  const subtabs = [
    { id: 'assets', label: 'Asset Drill-Down', icon: Server, testid: 'tab-asset-drilldown' },
    { id: 'topology', label: '3D Risk Topology', icon: Globe, testid: 'tab-3d-topology' },
    { id: 'fair', label: 'FAIR Parameters', icon: Cpu, testid: 'tab-fair' },
    { id: 'controls', label: 'ILP Control Knapsack', icon: Wallet, testid: 'tab-controls' },
    { id: 'compliance', label: 'Compliance Mapping', icon: Landmark, testid: 'tab-compliance' },
    { id: 'ledger', label: 'Tamper-Evidence Ledger', icon: Hash, testid: 'tab-ledger' },
  ];

  return (
    <div className="space-y-6" data-testid="technical-drilldown">
      {/* Top Technical Header */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Technical Drill-Down</h1>
          <p className="text-slate-400 text-sm mt-1">
            Analyst-oriented asset/vulnerability drill-down, FAIR parameter transparency, ILP knapsack optimizer, multi-framework compliance mapping, and tamper-evident ledger.
          </p>
        </div>

        {/* Sub-tab navigation */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs flex-wrap">
          {subtabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                activeSubTab === t.id ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
              data-testid={t.testid}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- ASSETS ---------- */}
      {activeSubTab === 'assets' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-400" />
                <h3 className="font-semibold text-sm text-white">Asset Inventory (Click asset to drill down)</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono-code">Level 1: Asset Grid</span>
            </div>

            {assets.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No risk breakdown available. Run the risk simulation first.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/60">
                {assets.map((asset) => (
                  <div
                    key={asset.asset_id}
                    onClick={() => setSelectedAsset(asset)}
                    className="p-4 hover:bg-slate-900/60 cursor-pointer transition-all flex items-center justify-between"
                    data-testid={`asset-item-${asset.asset_name}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400">
                        <Server className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white font-mono-code">{asset.asset_name}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono-code ${asset.criticality === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                            {asset.criticality}
                          </span>
                          {asset.kev_vulnerabilities_count > 0 && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-red-500/20 text-red-300 font-semibold font-mono-code">
                              {asset.kev_vulnerabilities_count} CISA KEV
                            </span>
                          )}
                          {asset.flagged_for_review && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-mono-code">
                              Review Required (PRD §6.1)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">
                          Type: {asset.asset_type} | BU: {asset.business_unit} | {asset.vulnerabilities_count} vuln(s)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-right shrink-0">
                      <div>
                        <div className="text-xs font-bold text-cyan-400 font-mono-code">{formatINR(asset.eal_inr)}</div>
                        <div className="text-[10px] text-slate-500">Asset EAL</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Level 2 Asset Detail Drill-Down Modal */}
      {selectedAsset && (
        <div data-testid="asset-detail-modal" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 max-w-2xl w-full space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-mono-code" data-testid="selected-asset-title">{selectedAsset.asset_name}</h3>
                  <p className="text-xs text-slate-400">Technical Asset Detail View (Level 2)</p>
                </div>
              </div>
              <button onClick={() => setSelectedAsset(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-500">Asset Type</span>
                <div className="font-bold text-white mt-1">{selectedAsset.asset_type}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-500">Criticality</span>
                <div className="font-bold text-amber-400 mt-1">{selectedAsset.criticality}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-500">Asset EAL Exposure</span>
                <div className="font-bold text-cyan-400 mt-1 font-mono-code">{formatINR(selectedAsset.eal_inr)}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-500">CISA KEV Exploits</span>
                <div className="font-bold text-red-400 mt-1">{selectedAsset.kev_vulnerabilities_count || 0}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-2">FAIR Inputs (single-loss & probability model)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500">Threat Event Frequency</span>
                  <div className="font-bold text-white mt-1 font-mono-code">{selectedAsset.threat_event_frequency}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500">Vulnerability Likelihood (EPSS)</span>
                  <div className="font-bold text-white mt-1 font-mono-code">{selectedAsset.vulnerability_likelihood}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500">Susceptibility</span>
                  <div className="font-bold text-white mt-1 font-mono-code">{selectedAsset.susceptibility}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500">Single Loss Expectancy</span>
                  <div className="font-bold text-amber-400 mt-1 font-mono-code">{formatINR(selectedAsset.single_loss_expectancy_inr)}</div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/20 text-[11px] text-slate-400">
              <strong className="text-cyan-300">Exposure Factor (composite): {selectedAsset.exposure_factor_composite}</strong> — decomposed 5-weight estimate (data sensitivity, internet exposure, exploit maturity, privilege required, monitoring).
            </div>
          </div>
        </div>
      )}

      {/* ---------- 3D TOPOLOGY GRAPH ---------- */}
      {activeSubTab === 'topology' && (
        <RiskGraph3D
          riskBreakdown={riskBreakdown}
          optimizationData={optimizationData}
          riskData={riskData}
        />
      )}

      {/* ---------- FAIR ---------- */}
      {activeSubTab === 'fair' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Open FAIR Exposure Factor (transparent & adjustable)</h3>
              <p className="text-xs text-slate-400 mt-1">
                The composite exposure factor is decomposed into 5 weighted sub-factors. These are <strong className="text-amber-400">estimates, not objective facts</strong> (Addendum v2 SS3.2) and can be adjusted before recomputing.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {EF_FIELDS.map((f) => (
                <div key={f.key}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300">{f.label}</span>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      value={efWeights[f.key]}
                      onChange={(e) => setEfWeight(f.key, e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 w-16 text-right text-cyan-400 font-mono-code text-xs focus:outline-none focus:border-cyan-500"
                      aria-label={f.label}
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={efWeights[f.key]}
                    onChange={(e) => setEfWeight(f.key, e.target.value)}
                    className="w-full accent-cyan-500"
                  />
                </div>
              ))}
              <button
                onClick={() => onFairRecompute && onFairRecompute(efWeights)}
                disabled={isFairRecomputing || !assets.length}
                className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 transition-all disabled:opacity-50"
                data-testid="fair-recompute-btn"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFairRecomputing ? 'animate-spin' : ''}`} />
                {isFairRecomputing ? 'Recomputing...' : 'Recompute Risk with these weights'}
              </button>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Per-asset FAIR inputs (from last simulation)</h4>
              {assets.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800 text-left">
                        <th className="py-2 pr-2">Asset</th>
                        <th className="py-2 pr-2">TEF</th>
                        <th className="py-2 pr-2">Vuln Like.</th>
                        <th className="py-2 pr-2">SLE (₹)</th>
                        <th className="py-2">EF</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assets.map((a) => (
                        <tr key={a.asset_id} className="border-b border-slate-800/60">
                          <td className="py-2 pr-2 text-cyan-400 font-mono-code">{a.asset_name}</td>
                          <td className="py-2 pr-2 font-mono-code">{a.threat_event_frequency}</td>
                          <td className="py-2 pr-2 font-mono-code">{a.vulnerability_likelihood}</td>
                          <td className="py-2 pr-2 font-mono-code">{formatINR(a.single_loss_expectancy_inr)}</td>
                          <td className="py-2 font-mono-code">{a.exposure_factor_composite}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Run the risk simulation to see per-asset FAIR inputs.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- CONTROLS ---------- */}
      {activeSubTab === 'controls' && (
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">PuLP ILP Control Selection Knapsack</h3>
                <p className="text-xs text-slate-400 mt-1">Maximizing financial risk reduction (ΔEAL) subject to a budget ceiling. Only proposed controls are selectable.</p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={`/api/v1/optimization/export/csv?budget=${budgetInput}`}
                  download
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-cyan-400 hover:bg-slate-800 transition-all font-mono-code"
                  data-testid="btn-export-csv"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Export CSV
                </a>
                <a
                  href={`/api/v1/optimization/export/jira?budget=${budgetInput}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-indigo-400 hover:bg-slate-800 transition-all font-mono-code"
                  data-testid="btn-export-jira"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Jira Backlog Payload
                </a>
                <span className="text-xs text-slate-400">Budget (₹):</span>
                <input
                  type="number"
                  step="500000"
                  value={budgetInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBudgetInput(val);
                    onBudgetChange && onBudgetChange(val);
                  }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-cyan-400 font-mono-code w-36 focus:outline-none focus:border-cyan-500"
                  data-testid="budget-input"
                />
              </div>
            </div>

            {!optimizationData ? (
              <p className="text-xs text-slate-500">Loading optimization results…</p>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-xs text-slate-400">Selected Cost</span>
                    <div className="text-xl font-bold text-white mt-1 font-mono-code">{formatINR(optimizationData.total_cost_inr)}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-xs text-slate-400">Net Benefit</span>
                    <div className="text-xl font-bold text-emerald-400 mt-1 font-mono-code">{formatINR(optimizationData.portfolio_net_benefit_inr)}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-xs text-slate-400">Portfolio ROSI</span>
                    <div className="text-xl font-bold text-cyan-400 mt-1 font-mono-code">+{optimizationData.portfolio_rosi_percent}%</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-xs text-slate-400">Initiatives Selected</span>
                    <div className="text-xl font-bold text-indigo-400 mt-1 font-mono-code">{optimizationData.selected_controls_count}</div>
                  </div>
                </div>

                <h4 className="text-sm font-semibold text-white">Selected Controls</h4>
                {selectedControls.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800 text-left">
                          <th className="py-2 pr-2">Control</th>
                          <th className="py-2 pr-2">Category</th>
                          <th className="py-2 pr-2 text-right">Cost (₹)</th>
                          <th className="py-2 pr-2 text-right">Net Benefit (₹)</th>
                          <th className="py-2 text-right">B:C</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedControls.map((c) => (
                          <tr key={c.id} className="border-b border-slate-800/60">
                            <td className="py-2 pr-2 font-mono-code text-white">{c.name}</td>
                            <td className="py-2 pr-2">{c.category}</td>
                            <td className="py-2 pr-2 text-right font-mono-code">{formatINR(c.cost_inr)}</td>
                            <td className="py-2 pr-2 text-right font-mono-code text-emerald-400">{formatINR(c.net_benefit_inr)}</td>
                            <td className="py-2 text-right font-mono-code">{c.benefit_to_cost_ratio}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No controls selected at this budget.</p>
                )}

                {unselectedControls.length > 0 && (
                  <>
                    <h4 className="text-sm font-semibold text-white pt-2">Not selected / already implemented</h4>
                    <div className="space-y-1.5">
                      {unselectedControls.map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60">
                          <span className="font-mono-code text-slate-300">
                            {c.name} <span className="text-slate-500">({c.status})</span>
                          </span>
                          <span className="text-slate-500 font-mono-code">B:C {c.benefit_to_cost_ratio}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <p className="text-[11px] text-slate-500">{optimizationData.disclaimer}</p>
              </div>
            )}
          </div>

          {/* Investment-vs-Risk-Reduction ROSI Curve (Tier 1 #2) & Multi-budget compare (Tier 2 #4) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ROSI Efficient Frontier Line Chart */}
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">Investment vs Risk Reduction Curve</h3>
              <p className="text-xs text-slate-400">Efficient Frontier: EAL reduction achievable at varying budget levels</p>
              {investmentCurve.length ? (
                <div data-testid="rosi-curve-container" className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={investmentCurve}>
                      <XAxis dataKey="budget_inr" stroke="#64748b" fontSize={10} tickFormatter={(v) => `₹${(v / 1000000).toFixed(0)}M`} />
                      <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `₹${(v / 1000000).toFixed(1)}M`} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px' }}
                        formatter={(val) => [formatINR(val), 'Risk Reduction']}
                      />
                      <Line type="monotone" dataKey="total_eal_reduction_inr" stroke="#10b981" strokeWidth={2.5} dot={{ fill: '#10b981' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Loading curve data…</p>
              )}
            </div>

            {/* Multi-Budget Scenario Comparison Table */}
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">Multi-Budget Side-by-Side Comparison</h3>
              <p className="text-xs text-slate-400">Comparing ₹50L vs ₹1Cr vs ₹2Cr security investment scenarios</p>
              {multiBudgetScenarios?.scenarios ? (
                <div data-testid="multi-budget-scenarios" className="space-y-3">
                  {multiBudgetScenarios.scenarios.map((sc, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white font-mono-code">{formatINR(sc.budget_inr)} Budget</span>
                        <div className="text-[11px] text-slate-400 mt-0.5">{sc.selected_controls_count} controls selected</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-400 font-mono-code">+{sc.portfolio_rosi_percent}% ROSI</div>
                        <div className="text-[10px] text-cyan-300 font-mono-code">EAL ↓ {formatINR(sc.total_eal_reduction_inr)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Loading comparison scenarios…</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- COMPLIANCE ---------- */}
      {activeSubTab === 'compliance' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Multi-Framework Compliance Posture Mapping</h3>
              <p className="text-xs text-slate-400 mt-1">Versioned coverage across ISO 27001, NIST CSF 2.0, CIS Controls, RBI CSF, and SEBI CSCRF.</p>
            </div>
            <a
              href="/api/v1/compliance/export/iso27001?format=csv"
              download
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-cyan-400 hover:bg-slate-800 transition-all font-mono-code"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV Evidence
            </a>
          </div>

          {!complianceData || !complianceData.frameworks?.length ? (
            <p className="text-xs text-slate-500">No compliance data available.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {complianceData.frameworks.map((fw) => (
                  <div key={fw.framework} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">{fw.framework}</span>
                      <span className="px-2 py-0.5 rounded text-xs bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono-code">{fw.version}</span>
                    </div>
                    <div className="flex items-baseline justify-between pt-2">
                      <span className="text-2xl font-bold text-white font-mono-code">{fw.coverage_percentage}%</span>
                      <span className="text-xs text-amber-400 font-mono-code">
                        {fw.mapped_count} mapped · {fw.partially_mapped_count} partial · {fw.gaps_count} gaps
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400">
                {complianceData.disclaimer}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------- LEDGER ---------- */}
      {activeSubTab === 'ledger' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Tamper-Evidence Ledger (SHA-256 hash chain)</h3>
              <p className="text-xs text-slate-400 mt-1">Each entry stores a canonical payload hash plus the previous entry's block hash, forming a verifiable audit chain without a blockchain dependency.</p>
            </div>
          </div>

          {!ledgerData ? (
            <p className="text-xs text-slate-500">Ledger not available.</p>
          ) : (
            <div className="space-y-4">
              <div className={`flex items-center gap-3 p-4 rounded-xl border ${ledgerData.chain_valid ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-300' : 'bg-red-500/5 border-red-500/30 text-red-300'}`}>
                {ledgerData.chain_valid ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                <div className="text-xs">
                  <strong className="block text-sm">Integrity: {ledgerData.integrity}</strong>
                  {ledgerData.valid_entries} / {ledgerData.total_entries} entries validate against their recomputed hashes.
                </div>
              </div>

              {ledgerData.entries?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800 text-left">
                        <th className="py-2 pr-2">Type</th>
                        <th className="py-2 pr-2">Valid</th>
                        <th className="py-2">Block Hash (SHA-256)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledgerData.entries.map((e) => (
                        <tr key={e.entry_id} className="border-b border-slate-800/60">
                          <td className="py-2 pr-2 font-mono-code text-white">{e.entry_type}</td>
                          <td className="py-2 pr-2">
                            {e.valid ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-red-400" />
                            )}
                          </td>
                          <td className="py-2 font-mono-code text-slate-400 break-all">{e.block_hash}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No ledger entries yet. Run a demo reset to seed one.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
