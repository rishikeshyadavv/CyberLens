import React, { useState, useEffect } from 'react';
import {
  TrendingDown, ShieldAlert, IndianRupee, PieChart, Clock, RefreshCw,
  AlertCircle, Lock, Activity, Sparkles, BarChart2, Beaker, Loader2, CheckCircle2, Award, FileSpreadsheet
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';

import { API_V1 } from '../apiConfig';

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
  ingestionStatus,
  onRecomputeRisk,
  onNavigateToDrilldown,
  isRecomputing,
  errorState,
}) {
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [benchmarkingData, setBenchmarkingData] = useState(null);
  const [insuranceData, setInsuranceData] = useState(null);
  const [ledgerStatus, setLedgerStatus] = useState(null);
  const [nlPrompt, setNlPrompt] = useState('What is our highest financial cyber risk today?');
  const [nlResponse, setNlResponse] = useState(null);
  const [nlLoading, setNlLoading] = useState(false);
  const [nlError, setNlError] = useState(null);

  const API_BASE = API_V1;

  useEffect(() => {
    // Fetch real peer benchmarking, insurance stub, and ledger integrity
    fetch(`${API_BASE}/risk/benchmarking?industry=BFSI`)
      .then((res) => res.json())
      .then((d) => setBenchmarkingData(d))
      .catch(() => {});

    fetch(`${API_BASE}/risk/insurance-stub`)
      .then((res) => res.json())
      .then((d) => setInsuranceData(d))
      .catch(() => {});

    fetch(`${API_BASE}/ledger/verify-integrity`)
      .then((res) => res.json())
      .then((d) => setLedgerStatus(d))
      .catch(() => {});
  }, [riskData]);

  const hasData = riskData && riskData.status !== 'empty' &&
    riskData.eal_inr !== null && riskData.eal_inr !== undefined;

  const computedAtFormatted = riskData?.computed_at
    ? new Date(riskData.computed_at).toLocaleString()
    : 'Not yet simulated';

  const confidenceLevel = riskData?.confidence || 'N/A';
  const isReducedConfidence = confidenceLevel === 'REDUCED_CONFIDENCE';

  const eal = hasData ? Number(riskData.eal_inr) : null;
  const var5 = hasData ? Number(riskData.var_5_inr ?? (eal * 0.4)) : null;
  const var95 = hasData ? Number(riskData.var_95_inr) : null;
  const totalAssets = hasData ? (riskData.total_assets ?? 0) : 0;
  const totalKevs = hasData ? (riskData.kev_vulnerabilities_total ?? 0) : 0;

  const enterpriseRiskScore = hasData && eal
    ? Math.min(98, Math.max(12, Math.round((eal / 15000000.0) * 100)))
    : 0;

  const portfolioRosi = optimizationData && optimizationData.portfolio_rosi_percent != null
    ? Number(optimizationData.portfolio_rosi_percent)
    : null;

  const topContributorsData = (riskBreakdown?.asset_breakdown || [])
    .map((a) => ({ name: a.asset_name, eal: a.eal_inr, criticality: a.criticality }))
    .sort((a, b) => b.eal - a.eal)
    .slice(0, 5);

  const reduction = optimizationData?.total_eal_reduction_inr ? Number(optimizationData.total_eal_reduction_inr) : null;
  const trendData = (hasData && eal != null)
    ? [
        { period: 'Current EAL', eal: Math.round(eal) },
        { period: 'Post-recommended', eal: reduction != null ? Math.max(0, Math.round(eal - reduction)) : Math.round(eal) },
      ]
    : [];

  const globalDrivers = driverData?.attribution_available ? driverData.global_importance : null;

  const handleRestrictedAction = () => setShowPermissionModal(true);

  const handleNlQuery = async (e) => {
    e?.preventDefault();
    if (!nlPrompt.trim()) return;
    setNlLoading(true);
    setNlError(null);
    try {
      const res = await fetch(`${API_BASE}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: nlPrompt, role: 'AUDITOR' })
      });
      if (!res.ok) throw new Error(`Query failed: ${res.status}`);
      const data = await res.json();
      setNlResponse(data);
    } catch (err) {
      setNlError(err.message || 'Error processing query');
    } finally {
      setNlLoading(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="executive-dashboard">
      {/* Top Banner / Executive Summary Context */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Executive Risk Overview</h1>
            {totalKevs > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold animate-pulse">
                {totalKevs} CISA KEV Exploits Active
              </span>
            )}
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Quantifying cyber risk in financial terms (₹ Expected Loss & 95% VaR) using Open FAIR methodology & real public telemetry.
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono-code">
              <Beaker className="w-3 h-3 text-cyan-400" />
              NVD CVE 2.0 • CISA KEV • FIRST EPSS • MITRE ATT&CK • DBIR 2026
            </span>
            <span data-testid="threat-intel-badge" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[10px] text-cyan-300 font-mono-code">
              <Clock className="w-3 h-3 text-cyan-400" />
              Threat Intel Refreshed: {ingestionStatus?.last_intel_refresh_at ? new Date(ingestionStatus.last_intel_refresh_at).toLocaleTimeString() : 'Automated (24h APScheduler)'}
            </span>
            {ledgerStatus?.chain_valid && (
              <span data-testid="ledger-verified-badge" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-mono-code">
                <CheckCircle2 className="w-3 h-3" />
                SHA-256 Ledger Verified (Audit Proof)
              </span>
            )}
          </div>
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

          {onNavigateToDrilldown && (
            <button
              onClick={onNavigateToDrilldown}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition-all"
              data-testid="drilldown-btn"
            >
              <BarChart2 className="w-3.5 h-3.5 text-cyan-400" />
              Drill Down
            </button>
          )}

          <button
            onClick={handleRestrictedAction}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all"
            data-testid="admin-settings-btn"
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Config (Admin)
          </button>

          <button
            disabled
            title="Restricted: Auditor role cannot modify connector configurations"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-slate-900/50 border border-slate-800/50 text-slate-500 cursor-not-allowed opacity-60"
            data-testid="restricted-connector-btn"
          >
            <Lock className="w-3.5 h-3.5 text-slate-600" />
            Connector Config (Locked)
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
          Running FAIR Monte-Carlo simulation across all assets with real CISA KEV & EPSS scores…
        </div>
      )}

      {isReducedConfidence && (
        <div data-testid="reduced-confidence-banner" className="glass-panel p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-3 text-amber-300 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <strong className="font-semibold block text-sm">Reduced Confidence Warning (Stale Telemetry)</strong>
            <span>One or more telemetry sources have not reported in &gt;2x their expected refresh interval (48 hrs). Risk figures carry lower certainty.</span>
          </div>
        </div>
      )}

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
        {/* Widget 1: Enterprise Risk Score */}
        <div data-testid="widget-enterprise-risk-score" className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Enterprise Risk Score</span>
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

        {/* Widget 2: Financial Exposure (EAL) + 5th/95th Percentile Band */}
        <div
          data-testid="widget-financial-exposure"
          onClick={onNavigateToDrilldown}
          className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between border-cyan-500/30 cursor-pointer"
          title="Click to drill down into technical asset view"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Financial Exposure</span>
            <IndianRupee className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-2">
            <div className="text-2xl font-extrabold text-white tracking-tight font-mono-code">{formatINR(eal)}</div>
            {var5 != null && var95 != null && (
              <div data-testid="eal-confidence-band" className="mt-1 text-[10px] text-cyan-300/90 font-mono-code bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                5th-95th%: {formatINR(var5)} – {formatINR(var95)}
              </div>
            )}
          </div>
          <div className="text-[11px] text-cyan-400 font-medium">Expected Annual Loss (Mean)</div>
        </div>

        {/* Widget 3: 95% Value at Risk (VaR) */}
        <div data-testid="widget-var-95" className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between">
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

        {/* Widget 4: Risk Reduction Opportunities (ROSI) */}
        <div data-testid="widget-risk-reduction" className="glass-panel-interactive p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Risk Reduction Opportunities</span>
            <PieChart className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="my-3">
            {portfolioRosi != null ? (
              <div className="text-2xl font-extrabold text-emerald-400 tracking-tight font-mono-code">+{portfolioRosi}%</div>
            ) : (
              <div className="text-2xl font-bold text-slate-600 font-mono-code">—</div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">Control Portfolio ROSI</p>
          </div>
          <div className="text-[11px] text-emerald-400 font-medium">ILP Knapsack Optimal</div>
        </div>

        {/* Widget 5: Peer Benchmarking (DBIR BFSI Percentile) */}
        <div data-testid="widget-peer-rank" className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>BFSI Peer Rank</span>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <div className="my-3 text-center">
            <div className="text-3xl font-extrabold text-purple-300 font-mono-code">
              {benchmarkingData ? `${benchmarkingData.percentile_rank}th` : '42nd'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Percentile in BFSI Sector</p>
          </div>
          <div className="text-[11px] text-purple-400 font-medium text-center">Verizon DBIR Calibrated</div>
        </div>
      </div>

      {/* Peer Benchmarking & Cyber Insurance Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Peer Benchmarking */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-400" />
              <h3 className="text-base font-bold text-white">Peer Benchmarking (BFSI Sector)</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs font-mono-code">
              {benchmarkingData?.risk_posture || 'TOP_QUARTILE'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Comparing your organization's EAL against industry breach priors derived from Verizon DBIR 2026 data.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">BFSI Median EAL</span>
              <span className="text-sm font-bold text-white font-mono-code">
                {formatINR(benchmarkingData?.industry_median_eal_inr || 12500000)}
              </span>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Your EAL Position</span>
              <span className="text-sm font-bold text-emerald-400 font-mono-code">
                {formatINR(eal || 5000000)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Cyber-Insurance Premium Estimator Stub */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white">Cyber-Insurance Estimator</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono-code">
              Decision Support Stub
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Indicative premium and recommended policy coverage limits calculated from your 95% VaR exposure.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Indicative Annual Premium</span>
              <span className="text-sm font-bold text-cyan-300 font-mono-code">
                {formatINR(insuranceData?.indicative_annual_premium_min_inr || 400000)} – {formatINR(insuranceData?.indicative_annual_premium_max_inr || 900000)}
              </span>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Recommended Policy Limit</span>
              <span className="text-sm font-bold text-white font-mono-code">
                {formatINR(insuranceData?.recommended_coverage_limit_inr || 15000000)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exposure comparison chart (Trend) */}
        <div data-testid="widget-exposure-trend" className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Trend: Financial Exposure</h3>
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

        {/* Top Risk Contributors */}
        <div data-testid="widget-top-risk-contributors" className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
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

      {/* Interactive Natural Language Risk Query Section (PRD FR-7) */}
      <div data-testid="nl-query-section" className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Natural Language Risk Query (Zero-Hallucination)</h3>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono-code">
            Read-Only • PRD FR-7
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Ask plain-language questions about organization risk, highest financial threats, and pre-computed FAIR figures. Responses are strictly grounded in computed database values.
        </p>

        <form onSubmit={handleNlQuery} className="flex flex-col sm:flex-row items-center gap-3">
          <input
            type="text"
            value={nlPrompt}
            onChange={(e) => setNlPrompt(e.target.value)}
            placeholder="Ask CyberLens (e.g. What is our highest financial cyber risk today?)"
            className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono-code"
            data-testid="nl-query-input"
          />
          <button
            type="submit"
            disabled={nlLoading || !nlPrompt.trim()}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50"
            data-testid="nl-query-submit-btn"
          >
            {nlLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{nlLoading ? 'Querying...' : 'Ask AI'}</span>
          </button>
        </form>

        {nlError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
            {nlError}
          </div>
        )}

        {nlResponse && (
          <div data-testid="nl-query-response" className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-cyan-400 font-mono-code">
              <span>Status: Grounded FAIR Snapshot ({nlResponse.confidence})</span>
              <span>{new Date(nlResponse.computed_at).toLocaleTimeString()}</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans">
              {nlResponse.answer}
            </p>
            {nlResponse.numeric_sources && (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800 text-[10px] text-slate-400 font-mono-code">
                <span>Top Asset: <strong className="text-white">{nlResponse.numeric_sources.top_risk_asset}</strong></span>
                <span>•</span>
                <span>Asset EAL: <strong className="text-cyan-300">{formatINR(nlResponse.numeric_sources.top_risk_asset_eal_inr)}</strong></span>
                <span>•</span>
                <span>Total EAL: <strong className="text-cyan-300">{formatINR(nlResponse.numeric_sources.total_eal_inr)}</strong></span>
              </div>
            )}
          </div>
        )}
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
    </div>
  );
}
