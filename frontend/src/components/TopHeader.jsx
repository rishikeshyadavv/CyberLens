import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Download,
  Activity,
  User,
  Database,
  Lock,
  X,
  AlertTriangle
} from 'lucide-react';
import { API_V1 } from '../apiConfig';

export default function TopHeader({
  activeTab,
  onRecomputeRisk,
  isRecomputing,
  onResetDemo,
  isResetting,
  healthStatus,
  onTriggerIngestion,
  isIngesting
}) {
  const [showAdminModal, setShowAdminModal] = useState(false);

  const getPageMeta = (tab) => {
    switch (tab) {
      case 'drivers':
        return {
          title: 'Risk Drivers & ML Attribution (SHAP)',
          subtitle: 'Explainable AI attribution of Expected Annual Loss (₹) per asset and threat vector',
        };
      case 'optimization':
        return {
          title: 'Security Budget Optimization & Knapsack Solver',
          subtitle: 'Integer Linear Programming (PuLP) - Maximize ΔEAL Risk Reduction under Capital Constraints',
        };
      case 'compliance':
        return {
          title: 'Compliance Posture & Framework Coverage',
          subtitle: 'Automated Telemetry Cross-Walk to ISO 27001, NIST CSF, CIS, RBI CSF & SEBI CSCRF',
        };
      case 'ledger':
        return {
          title: 'Cryptographic Audit Ledger & Tamper Evidence',
          subtitle: 'SHA-256 Hash Chain Integrity Verification over In-App Events and Simulations',
        };
      case 'query':
        return {
          title: 'AI Decision Support & Quantitative NL Query',
          subtitle: 'Zero-Hallucination Query Engine over FAIR Monte Carlo Models & What-If Simulation',
        };
      case 'technical':
        return {
          title: 'Technical Risk Topology & Asset Drill-Down',
          subtitle: 'Deep Asset-Level Telemetry, Exposure Factor Decomposition & 3D Network Graph',
        };
      case 'executive':
      default:
        return {
          title: 'Executive Overview & Financial Risk Posture',
          subtitle: 'Expected Annual Loss (₹ EAL), Value at Risk (95% VaR) and Portfolio ROSI',
        };
    }
  };

  const meta = getPageMeta(activeTab);

  return (
    <>
      <header className="h-16 bg-[#0E0E10] border-b border-[#242428] px-6 flex items-center justify-between gap-4 sticky top-0 z-40">
        {/* Left: Dynamic Title */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#E8352E] uppercase tracking-widest font-mono-code">
              CYBERLENS / {activeTab.toUpperCase()}
            </span>
          </div>
          <h1 className="text-sm font-semibold text-white truncate">{meta.title}</h1>
        </div>

        {/* Right: Actions & Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Telemetry Ingestion Trigger */}
          <button
            onClick={onTriggerIngestion}
            disabled={isIngesting}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-300 hover:text-white hover:border-neutral-500 transition-all disabled:opacity-50"
            title="Trigger synthetic SIEM/NVD telemetry ingestion"
          >
            <Database className={`w-3.5 h-3.5 text-neutral-400 ${isIngesting ? 'animate-spin' : ''}`} />
            <span>{isIngesting ? 'Ingesting...' : 'Trigger Ingestion'}</span>
          </button>

          {/* Primary Action: Run Risk Simulation */}
          <button
            onClick={onRecomputeRisk}
            disabled={isRecomputing}
            data-testid="recompute-risk-btn"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#E8352E] hover:bg-[#D32B25] text-white text-xs font-medium transition-all shadow-sm disabled:opacity-50"
            title="Run Monte Carlo simulation (10,000 runs)"
          >
            <Play className={`w-3.5 h-3.5 fill-current ${isRecomputing ? 'animate-pulse' : ''}`} />
            <span>{isRecomputing ? 'Simulating...' : 'Run Risk Simulation'}</span>
          </button>

          {/* Download PDF report button */}
          <a
            href={`${API_V1}/report/pdf`}
            download="cyberlens_risk_report.pdf"
            data-testid="pdf-export-btn"
            className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-300 hover:text-white transition-all"
            title="Export executive PDF report"
          >
            <Download className="w-3.5 h-3.5 text-neutral-400" />
            <span>Report PDF</span>
          </a>

          {/* Reset Demo button */}
          {onResetDemo && (
            <button
              onClick={onResetDemo}
              disabled={isResetting}
              data-testid="reset-demo-btn"
              className="p-1.5 rounded bg-[#18181B] border border-[#2A2A30] text-neutral-400 hover:text-white transition-all disabled:opacity-50"
              title="Reset Demo to synthetic baseline"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            </button>
          )}

          {/* Health status badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141416] border border-[#242428] text-[11px]"
            title={`Backend API: ${healthStatus}`}
          >
            <Activity
              className={`w-3 h-3 ${
                healthStatus === 'healthy'
                  ? 'text-[#22C55E] animate-pulse'
                  : healthStatus === 'unhealthy'
                  ? 'text-[#E8352E]'
                  : 'text-[#F59E0B]'
              }`}
            />
            <span
              className={`font-mono-code ${
                healthStatus === 'healthy'
                  ? 'text-[#22C55E]'
                  : healthStatus === 'unhealthy'
                  ? 'text-[#E8352E]'
                  : 'text-[#F59E0B]'
              }`}
            >
              {healthStatus === 'healthy' ? 'CONNECTED' : healthStatus === 'unhealthy' ? 'OFFLINE' : 'CHECKING'}
            </span>
          </div>

          {/* User Profile Pill & Admin Settings button */}
          <button
            onClick={() => setShowAdminModal(true)}
            data-testid="profile-admin-btn"
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-300 hover:border-neutral-500 transition-all"
            title="Logged in as CISO (Restricted Controls)"
          >
            <div className="w-5 h-5 rounded-full bg-[#E8352E]/20 text-[#E8352E] flex items-center justify-center font-bold text-[10px]">
              V
            </div>
            <span className="hidden xl:inline text-neutral-200 font-medium">Dr. Vikram Sethi</span>
            <span className="text-[10px] text-neutral-400 font-mono-code">CISO</span>
          </button>
        </div>
      </header>

      {/* Permission Denied Modal for restricted admin action (PRD FR-16 compliance) */}
      {showAdminModal && (
        <div
          data-testid="top-permission-modal"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#141416] border border-[#242428] rounded-lg max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-[#E8352E]/10 border border-[#E8352E]/30 flex items-center justify-center text-[#E8352E]">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Permission Denied (FR-16)
                  </h3>
                  <p className="text-xs text-neutral-400">Restricted Administrative Setting</p>
                </div>
              </div>
              <button
                onClick={() => setShowAdminModal(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#1A1A1E] border border-[#2D2D32] rounded text-xs text-neutral-300 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#F59E0B] font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Zero-Mutation & Audit Guardrail</span>
              </div>
              <p className="leading-relaxed">
                Your role <strong className="text-white font-mono-code">CISO / AUDITOR</strong> has read-only decision support privileges.
                Direct telemetry tampering or automated production remediation is prohibited under Single-Tenant Prototype Scope.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowAdminModal(false)}
                className="px-4 py-1.5 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-200 hover:text-white"
              >
                Acknowledge & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
