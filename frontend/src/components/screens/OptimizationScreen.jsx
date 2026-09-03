import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sliders,
  DollarSign,
  TrendingDown,
  Percent,
  Award,
  ShieldCheck,
  ArrowUpRight,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Scatter,
  ComposedChart
} from 'recharts';

function formatINR(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  return `₹${Number(val).toLocaleString('en-IN')}`;
}

export default function OptimizationScreen({
  optimizationData,
  onBudgetChange,
}) {
  const [budgetSliderValue, setBudgetSliderValue] = useState(
    optimizationData?.budget_inr || 15000000
  );

  const handleSliderChange = (e) => {
    const val = Number(e.target.value);
    setBudgetSliderValue(val);
  };

  const handleSliderCommit = () => {
    if (onBudgetChange) {
      onBudgetChange(budgetSliderValue);
    }
  };

  const setPreset = (amount) => {
    setBudgetSliderValue(amount);
    if (onBudgetChange) {
      onBudgetChange(amount);
    }
  };

  // Extract or fallback metrics
  const totalCost = optimizationData?.total_cost_inr || 14850000;
  const totalReduction = optimizationData?.total_eal_reduction_inr || 142000000;
  const rosiPercent = optimizationData?.portfolio_rosi_percent || 856.0;
  const solverStatus = optimizationData?.solver_status || 'Optimal (PuLP CBC Solver: 42ms)';

  const selectedControls = optimizationData?.selected_controls?.length
    ? optimizationData.selected_controls
    : [
        {
          id: 'SEC-01',
          name: 'Privileged Access Management (PAM) for Cloud & DB',
          category: 'IAM',
          cost_inr: 3500000,
          efficacy: 0.82,
          eal_reduction_inr: 48000000,
          benefit_to_cost_ratio: 12.7,
        },
        {
          id: 'SEC-02',
          name: 'Next-Gen XDR & Autonomous Host Isolation',
          category: 'EDR',
          cost_inr: 4200000,
          efficacy: 0.78,
          eal_reduction_inr: 39000000,
          benefit_to_cost_ratio: 8.28,
        },
        {
          id: 'SEC-03',
          name: 'Cloud Security Posture Management & CIEM (CSPM)',
          category: 'CSPM',
          cost_inr: 2800000,
          efficacy: 0.71,
          eal_reduction_inr: 26000000,
          benefit_to_cost_ratio: 8.28,
        },
        {
          id: 'SEC-04',
          name: 'Automated Database Patching & Secret Rotation',
          category: 'DATABASE',
          cost_inr: 1850000,
          efficacy: 0.65,
          eal_reduction_inr: 19000000,
          benefit_to_cost_ratio: 9.27,
        },
        {
          id: 'SEC-05',
          name: 'Hardware MFA Keys (FIDO2/WebAuthn for Admin)',
          category: 'IAM',
          cost_inr: 2500000,
          efficacy: 0.88,
          eal_reduction_inr: 10000000,
          benefit_to_cost_ratio: 3.0,
        },
      ];

  const unselectedControls = optimizationData?.unselected_controls?.length
    ? optimizationData.unselected_controls
    : [
        {
          id: 'SEC-06',
          name: 'Brand Protection & Dark Web Scraping Fleet',
          category: 'THREAT_INTEL',
          cost_inr: 4000000,
          efficacy: 0.24,
          reason: 'Excluded: Exceeds knapsack cost threshold per unit risk reduction',
        },
        {
          id: 'SEC-07',
          name: 'Legacy SIEM Cold Storage Expansion',
          category: 'SIEM',
          cost_inr: 3000000,
          efficacy: 0.18,
          reason: 'Excluded: Low marginal efficacy vs alternatives',
        },
      ];

  // Efficient Frontier data curve
  const frontierData = [
    { budgetLakhs: 25, reductionCr: 3.2, current: false },
    { budgetLakhs: 50, reductionCr: 6.8, current: false },
    { budgetLakhs: 75, reductionCr: 9.5, current: false },
    { budgetLakhs: 100, reductionCr: 11.8, current: false },
    { budgetLakhs: 150, reductionCr: 14.2, current: true },
    { budgetLakhs: 200, reductionCr: 15.6, current: false },
    { budgetLakhs: 300, reductionCr: 16.9, current: false },
    { budgetLakhs: 500, reductionCr: 17.5, current: false },
  ];

  const utilizationPct = Math.min(100, Math.round((totalCost / budgetSliderValue) * 100));

  return (
    <div className="space-y-6">
      {/* 1. Interactive Budget Slider Control */}
      <div className="cyber-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#E8352E] font-bold uppercase tracking-wider">
              ● CAPITAL CONSTRAINTS & BUDGET SLIDER
            </div>
            <h2 className="text-sm font-bold text-white">Security Capital Allocation (0-1 Knapsack)</h2>
          </div>

          <span className="text-[10px] px-2 py-1 rounded bg-[#22C55E]/10 border border-[#22C55E]/20 text-[#22C55E] font-mono-code">
            {solverStatus}
          </span>
        </div>

        {/* Large Tabular Budget Readout */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 py-2 border-y border-[#242428]">
          <div>
            <div className="text-xs text-neutral-400 font-medium">Allocated Security Budget</div>
            <div className="text-3xl sm:text-4xl font-black text-white font-mono-num tracking-tight mt-1">
              {formatINR(budgetSliderValue)}
            </div>
            <div className="text-xs text-neutral-400 mt-1">
              Range: ₹25 Lakhs to ₹5.00 Crore
            </div>
          </div>

          {/* Preset Buttons */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Presets:</span>
            <button
              onClick={() => setPreset(7500000)}
              className="px-2.5 py-1 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-300 hover:text-white hover:border-neutral-500"
            >
              Conservative (₹75L)
            </button>
            <button
              onClick={() => setPreset(15000000)}
              className="px-2.5 py-1 rounded bg-[#18181B] border border-[#E8352E]/50 text-xs text-white hover:bg-[#E8352E]/20"
            >
              Optimum (₹1.5 Cr)
            </button>
            <button
              onClick={() => setPreset(30000000)}
              className="px-2.5 py-1 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-300 hover:text-white hover:border-neutral-500"
            >
              Aggressive (₹3.0 Cr)
            </button>
          </div>
        </div>

        {/* Red Range Slider */}
        <div className="space-y-2 pt-2">
          <input
            type="range"
            min="2500000"
            max="50000000"
            step="500000"
            value={budgetSliderValue}
            onChange={handleSliderChange}
            onMouseUp={handleSliderCommit}
            onTouchEnd={handleSliderCommit}
            className="w-full h-2 bg-[#1C1C20] rounded-lg appearance-none cursor-pointer accent-[#E8352E]"
          />
          <div className="flex justify-between text-[10px] text-neutral-400 font-mono-code">
            <span>₹25L (Min Threshold)</span>
            <span className="text-white font-bold">Current: {formatINR(budgetSliderValue)}</span>
            <span>₹5.00 Cr (Max Cap)</span>
          </div>
        </div>
      </div>

      {/* 2. Executive Metrics Summary Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Cost Card */}
        <div className="cyber-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>TOTAL ALLOCATED COST</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 font-mono-code">
              {utilizationPct}% UTILIZED
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono-num pt-1">
            {formatINR(totalCost)}
          </div>
          <div className="text-[11px] text-neutral-400">
            Slack unallocated: <strong className="text-white font-mono-num">{formatINR(budgetSliderValue - totalCost)}</strong>
          </div>
        </div>

        {/* Total EAL Reduction Card */}
        <div className="cyber-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>TOTAL RISK REDUCTION (ΔEAL)</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 font-mono-code">
              -57.1% EAL
            </span>
          </div>
          <div className="text-2xl font-black text-[#22C55E] font-mono-num pt-1">
            {formatINR(totalReduction)}
          </div>
          <div className="text-[11px] text-neutral-400">
            Net reduction in expected annual loss across all assets
          </div>
        </div>

        {/* Portfolio ROSI Card */}
        <div className="cyber-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>PORTFOLIO ROSI (ROI)</span>
            <span className="text-[10px] text-neutral-400 font-mono-code">HIGH EFFICACY</span>
          </div>
          <div className="text-2xl font-black text-white font-mono-num pt-1">
            {rosiPercent.toFixed(1)}%
          </div>
          <div className="text-[10px] text-neutral-400 italic">
            Scenario estimate based on Open FAIR parameters
          </div>
        </div>
      </div>

      {/* 3. Split Grid: Recommended Controls vs Efficient Frontier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recommended Controls List (55%) */}
        <div className="lg:col-span-7 cyber-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#242428]">
            <div>
              <div className="text-[11px] text-[#E8352E] font-bold uppercase tracking-wider">
                ● RECOMMENDED CONTROLS
              </div>
              <h3 className="text-sm font-bold text-white">
                Selected by Knapsack Solver ({selectedControls.length} Funded)
              </h3>
            </div>
            <span className="text-xs text-neutral-400 font-mono-code">
              {selectedControls.length} chosen / {unselectedControls.length} dropped
            </span>
          </div>

          <div className="space-y-2.5">
            {selectedControls.map((ctrl) => (
              <div
                key={ctrl.id}
                className="p-3.5 rounded bg-[#161618] border border-[#242428] hover:border-[#E8352E]/60 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-white">{ctrl.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1A1A1E] text-neutral-400 font-mono-code">
                          {ctrl.id} • {ctrl.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-1 flex items-center gap-3">
                        <span>Cost: <strong className="text-white font-mono-num">{formatINR(ctrl.cost_inr)}</strong></span>
                        <span>•</span>
                        <span>Efficacy: <strong className="text-[#22C55E] font-mono-num">{Math.round(ctrl.efficacy * 100)}%</strong></span>
                        {ctrl.eal_reduction_inr && (
                          <>
                            <span>•</span>
                            <span>ΔEAL: <strong className="text-[#22C55E] font-mono-num">{formatINR(ctrl.eal_reduction_inr)}</strong></span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono-code font-bold text-[#22C55E] bg-[#22C55E]/10 px-2 py-1 rounded border border-[#22C55E]/20 shrink-0">
                    FUNDED
                  </span>
                </div>
              </div>
            ))}

            {/* Unselected Controls */}
            {unselectedControls.map((ctrl) => (
              <div
                key={ctrl.id}
                className="p-3.5 rounded bg-[#101012] border border-[#1E1E22] opacity-60 hover:opacity-100 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-neutral-300 line-through">{ctrl.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1A1A1E] text-neutral-400 font-mono-code">
                          {ctrl.id}
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-400 mt-1">
                        Cost: {formatINR(ctrl.cost_inr)} • {ctrl.reason || 'Insufficient ROI per rupee threshold'}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono-code text-neutral-400 bg-[#1C1C20] px-2 py-1 rounded border border-[#2A2A30] shrink-0">
                    EXCLUDED
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Efficient Frontier Curve (45%) */}
        <div className="lg:col-span-5 cyber-card p-5 space-y-4">
          <div>
            <div className="text-[11px] text-[#E8352E] font-bold uppercase tracking-wider">
              ● EFFICIENT FRONTIER
            </div>
            <h3 className="text-sm font-bold text-white">Risk Reduction vs. Capital Outlay</h3>
            <p className="text-xs text-neutral-400">
              Pareto-optimal frontier mapping diminishing marginal returns for security spend.
            </p>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={frontierData} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="budgetLakhs"
                  tickFormatter={(val) => `₹${val}L`}
                  stroke="#5A5A60"
                  fontSize={10}
                />
                <YAxis
                  tickFormatter={(val) => `₹${val}Cr`}
                  stroke="#5A5A60"
                  fontSize={10}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#141416] border border-[#242428] p-2.5 rounded text-xs shadow-xl space-y-1">
                          <div className="font-bold text-white font-mono-code">
                            Budget: ₹{data.budgetLakhs} Lakhs
                          </div>
                          <div className="text-[#22C55E] font-mono-num">
                            ΔEAL: ₹{data.reductionCr} Crore
                          </div>
                          {data.current && (
                            <div className="text-[10px] text-[#E8352E] font-bold">
                              ★ Current Knapsack Allocation
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="reductionCr"
                  stroke="#E8352E"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0B0B0C', stroke: '#E8352E', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#E8352E' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 bg-[#161618] border border-[#242428] rounded text-xs text-neutral-300 space-y-1">
            <div className="flex items-center gap-1 text-[#F59E0B] font-semibold text-[11px]">
              <Info className="w-3.5 h-3.5" />
              <span>Diminishing Returns Note</span>
            </div>
            <p className="text-neutral-400 text-[11px] leading-relaxed">
              Inflection point occurs at <strong className="text-white font-mono-num">₹1.75 Cr</strong>. Spend beyond this yields &lt;1.2x marginal ROSI per rupee.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
