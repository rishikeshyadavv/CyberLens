import React, { useState } from 'react';
import {
  TrendingDown, ShieldAlert, IndianRupee, PieChart, Clock, RefreshCw,
  AlertCircle, Lock, Activity, Sparkles, BarChart2, Beaker, Loader2
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';

function formatINR(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

export default function ExecutiveView({
  riskData,
  riskBreakdown,
  optimizationData,
  driverData,
  onRecomputeRisk,
  isRecomputing,
  errorState,
}) {
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  const hasData = riskData && riskData.status !== 'empty' &&
    riskData.eal_inr !== null && riskData.eal_inr !== undefined;

  const computedAtFormatted = riskData?.computed_at
    ? new Date(riskData.computed_at).toLocaleString()
    : 'Not yet simulated';

  const confidenceLevel = riskData?.confidence || 'N/A';
  const isReducedConfidence = confidenceLevel === 'REDUCED_CONFIDENCE';

  // Real, backend-computed figures only.
  const eal = hasData ? Number(riskData.eal_inr) : null;
  const var95 = hasData ? Number(riskData.var_95_inr) : null;
  const totalAssets = hasData ? (riskData.total_assets ?? 0) : 0;

  // Derived index (heuristic, labelled as derived estimate, not a raw FAIR figure).
  const enterpriseRiskScore = hasData && eal
    ? Math.min(98, Math.max(12, Math.round((eal / 15000000.0) * 100)))
    : 0;

  // Real optimized ROSI (from the ILP solver), never a fabricated fallback.
  const portfolioRosi = optimizationData && optimizationData.portfolio_rosi_percent != null
    ? Number(optimizationData.portfolio_rosi_percent)
    : null;

  // Top contributors driven from the real risk breakdown (asset_breakdown).
  const topContributorsData = (riskBreakdown?.asset_breakdown || [])
    .map((a) => ({ name: a.asset_name, eal: a.eal_inr, criticality: a.criticality }))
    .sort((a, b) => b.eal - a.eal)
    .slice(0, 5);

  // Honest "current vs. projected post-mitigation" comparison derived from the
  // optimizer output (scenario estimate), rather than fabricated historical quarters.
  const reduction = optimizationData?.total_eal_reduction_inr ? Number(optimizationData.total_eal_reduction_inr) : null;
  const trendData = (hasData && eal != null)
    ? [
        { period: 'Current EAL', eal: Math.round(eal) },
        { period: 'Post-recommended', eal: reduction != null ? Math.max(0, Math.round(eal - reduction)) : Math.round(eal) },
      ]
    : [];

  const globalDrivers = driverData?.attribution_available ? driverData.global_importance : null;

  const handleRestrictedAction = () => setShowPermissionModal(true);

  return (
    <div className="space-y-6" data-testid="executive-dashboard">
      {/* Top Banner / Executive Summary Context */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Executive Risk Overview</h1>
          <p className="text-slate-400 text-sm mt-1">
            Quantifying cyber risk in financial terms (₹ Expected Loss & 95% VaR) using Open FAIR methodology.
          </p>
          <span className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono-code">
            <Beaker className="w-3 h-3 text-cyan-400" />
            SYNTHETIC / PUBLIC TELEMETRY — DEMO DATA
          </span>
        </div>

        {/* Controls & Timestamp Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onRecomputeRisk}
            disabled={isRecomputing}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50"
            data-testid="recompute-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRecomputing ? 'animate-spin' : ''}`} />
            {isRecomputing ? 'Simulating Monte Carlo...' : 'Run Risk Simulation'}
          </button>

          <button
            onClick={handleRestrictedAction}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all"
            data-testid="admin-settings-btn"
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Config (Admin)
          </button>

          <div className="flex items-center gap-3 bg-slate-900/90 px-4 py-2 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Computed: <strong className="text-slate-200 font-mono-code">{computedAtFormatted}</strong></span>
            </div>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1.5 text-slate-400">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>Confidence: <strong data-testid="confidence-badge" className={isReducedConfidence ? 'text-amber-400 font-bold animate-pulse' : 'text-emerald-400 font-medium'}>{confidenceLevel}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {isRecomputing && (
        <div className="glass-panel p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5 flex items-center gap-3 text-cyan-300 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          Running FAIR Monte-Carlo simulation across all assets…
        </div>
      )}

      {/* Reduced-Confidence Warning Banner (PRD §10) */}
      {isReducedConfidence && (
        <div data-testid="reduced-confidence-banner" className="glass-panel p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-3 text-amber-300 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <strong className="font-semibold block text-sm">Reduced Confidence Warning (Stale Telemetry)</strong>
            <span>One or more telemetry sources have not reported in &gt;2x their expected refresh interval (48 hrs). Risk figures carry lower certainty.</span>
          </div>
        </div>
      )}

      {/* Error State Banner */}
      {errorState && (
        <div data-testid="error-state-banner" className="glass-panel p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex items-center gap-3 text-red-300 text-xs">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <strong className="font-semibold block text-sm">System Communication Error</strong>
            <span>{errorState}</span>
          </div>
        </div>
      )}

      {/* Five Primary Executive Widgets Grid (PRD FR-13) */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Widget 1: Enterprise Risk Index */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Enterprise Risk Index</span>
            <Sparkles className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-3 text-center">
            {hasData ? (
              <div className="inline-flex flex-col items-center">
                <span className="text-4xl font-extrabold text-white tracking-tight font-mono-code">
                  {enterpriseRiskScore}<span className="text-sm font-normal text-slate-500">/100</span>
                </span>
                <span className={`text-xs mt-1 font-semibold px-2 py-0.5 rounded-full ${enterpriseRiskScore > 70 ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                  {enterpriseRiskScore > 70 ? 'HIGH RISK' : 'MODERATE RISK'}
                </span>
              </div>
            ) : (
              <div className="text-3xl font-bold text-slate-600 font-mono-code">0/100</div>
            )}
          </div>
          <div className="text-xs text-slate-500 text-center">Derived estimate from EAL</div>
        </div>

        {/* Widget 2: Expected Annual Loss (EAL) */}
        <div className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Expected Annual Loss</span>
            <IndianRupee className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-white tracking-tight font-mono-code">{formatINR(eal)}</div>
            <p className="text-[11px] text-slate-400 mt-1">Mean annual loss exposure</p>
          </div>
          <div className="text-[11px] text-cyan-400 font-medium">FAIR Model Mean</div>
        </div>

        {/* Widget 3: 95% Value at Risk (VaR) */}
        <div className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>95% Value at Risk (VaR)</span>
            <TrendingDown className="w-4 h-4 text-amber-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-white tracking-tight font-mono-code">{formatINR(var95)}</div>
            <p className="text-[11px] text-slate-400 mt-1">95th percentile worst-case</p>
          </div>
          <div className="text-[11px] text-amber-400 font-medium">95% Risk Tail</div>
        </div>

        {/* Widget 4: Optimized ROSI */}
        <div className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Control Portfolio ROSI</span>
            <PieChart className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="my-3">
            {portfolioRosi != null ? (
              <div className="text-2xl font-extrabold text-emerald-400 tracking-tight font-mono-code">+{portfolioRosi}%</div>
            ) : (
              <div className="text-2xl font-bold text-slate-600 font-mono-code">—</div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">Risk reduction per ₹ spent</p>
          </div>
          <div className="text-[11px] text-emerald-400 font-medium">ILP Knapsack Optimal</div>
        </div>

        {/* Widget 5: Total Monitored Assets */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Telemetry Assets</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="my-3 text-center">
            <div className="text-3xl font-extrabold text-white font-mono-code">{totalAssets}</div>
            <p className="text-[11px] text-slate-400 mt-1">Active Monitored Hosts</p>
          </div>
          <div className="text-[11px] text-indigo-400 font-medium text-center">Continuous Ingestion</div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exposure comparison chart (derived, honest) */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Financial Exposure: Current vs. Projected</h3>
              <p className="text-xs text-slate-400">Current simulated EAL vs. projected post-recommended portfolio</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono-code">
              EAL (₹)
            </span>
          </div>

          {trendData.length ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorEal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="period" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} tickFormatter={(val) => `₹${(val / 1000000).toFixed(1)}M`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                    formatter={(val) => [formatINR(val), 'EAL']}
                  />
                  <Area type="monotone" dataKey="eal" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorEal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Run the risk simulation to populate this chart.</p>
          )}
        </div>

        {/* Top Risk Contributors (real asset breakdown) */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Top Financial Risk Contributors</h3>
              <p className="text-xs text-slate-400">Highest EAL contribution per monitored asset</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-mono-code">
              Asset EAL
            </span>
          </div>

          {topContributorsData.length ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topContributorsData} layout="vertical">
                  <XAxis type="number" stroke="#64748b" fontSize={11} tickFormatter={(val) => `₹${(val / 1000000).toFixed(1)}M`} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={130} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                    formatter={(val) => [formatINR(val), 'Asset EAL']}
                  />
                  <Bar dataKey="eal" radius={[0, 6, 6, 0]}>
                    {topContributorsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.criticality === 'CRITICAL' ? '#ef4444' : index === 1 ? '#f97316' : '#06b6d4'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No risk breakdown available yet.</p>
          )}
        </div>
      </div>

      {/* SHAP risk-driver attribution (scikit-learn + SHAP) */}
      {globalDrivers && globalDrivers.length > 0 && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Risk-Driver Attribution</h3>
              <p className="text-xs text-slate-400">Read-only SHAP explanation of which FAIR inputs drive each asset's EAL</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-mono-code">
              {driverData?.model || 'SHAP'}
            </span>
          </div>
          <div className="space-y-2">
            {globalDrivers.map((d) => (
              <div key={d.driver} className="flex items-center gap-3">
                <span className="text-xs text-slate-300 w-48 shrink-0">{d.label}</span>
                <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(2, d.pct)}%` }} />
                </div>
                <span className="text-xs text-slate-400 font-mono-code w-12 text-right">{d.pct}%</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">{driverData?.message}</p>
        </div>
      )}

      {/* Permission Denied Modal State (PRD §10 & FR-16) */}
      {showPermissionModal && (
        <div data-testid="permission-denied-modal" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="permission-denied-title">
          <div className="glass-panel p-6 rounded-2xl border border-red-500/30 max-w-md w-full text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 mx-auto flex items-center justify-center border border-red-500/20">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 id="permission-denied-title" className="text-lg font-bold text-white">Permission Denied (FR-16)</h3>
              <p className="text-slate-400 text-xs mt-2">
                Your current session role is <strong className="text-amber-400">AUDITOR (Read-Only)</strong>. Auditors can run queries and scenario simulations, but are strictly forbidden from modifying connector configurations, budgets, or live telemetry parameters.
              </p>
            </div>
            <button
              onClick={() => setShowPermissionModal(false)}
              className="w-full py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white hover:bg-slate-800 transition-all"
            >
              Acknowledge & Close
            </button>
          </div>
        </div>
      )}

      {/* Empty State Banner when no simulation has been run */}
      {!hasData && (
        <div data-testid="empty-state-banner" className="glass-panel p-8 rounded-2xl border border-dashed border-slate-700/80 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 mx-auto flex items-center justify-center border border-cyan-500/20">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-white">No Monte Carlo Simulation Run Yet</h3>
            <p className="text-slate-400 text-sm mt-1">
              Click <strong className="text-cyan-400">"Run Risk Simulation"</strong> above to calculate org-wide financial EAL and 95% VaR across monitored telemetry feeds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
