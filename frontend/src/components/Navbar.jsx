import React from 'react';
import { Shield, BarChart3, Cpu, RotateCcw, Activity, FileText } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, healthStatus, isResetting = false, onResetDemo }) {
  const healthLabel =
    healthStatus === 'healthy' ? 'Connected'
    : healthStatus === 'unhealthy' ? 'Unavailable'
    : 'Connecting...';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 text-cyan-400">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-white tracking-tight">CyberLens</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono-code">
                FAIR + Monte Carlo
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden lg:block">Quantitative Cyber Risk & Budget Optimizer</p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('executive')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'executive'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
            data-testid="tab-executive"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden md:inline">Executive View</span>
          </button>
          <button
            onClick={() => setActiveTab('technical')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'technical'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
            data-testid="tab-technical"
          >
            <Cpu className="w-4 h-4" />
            <span className="hidden md:inline">Technical Drill-down</span>
          </button>
        </div>

        {/* Demo actions + health */}
        <div className="flex items-center gap-2 shrink-0">
          {onResetDemo && (
            <button
              onClick={onResetDemo}
              disabled={isResetting}
              title="Reset demo data to a clean synthetic seed"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300 hover:text-white hover:border-cyan-500/40 transition-all disabled:opacity-50"
              data-testid="reset-demo-btn"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isResetting ? 'Resetting...' : 'Reset Demo'}</span>
            </button>
          )}
          <a
            href="/api/v1/report/pdf"
            download="cyberlens_risk_report.pdf"
            title="Download executive PDF report"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-medium hover:opacity-90 transition-all"
            data-testid="pdf-export-btn"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF Report</span>
          </a>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
            <Activity className={`w-3.5 h-3.5 ${healthStatus === 'healthy' ? 'text-emerald-400 animate-pulse' : healthStatus === 'unhealthy' ? 'text-red-400' : 'text-amber-400'}`} />
            <span className="hidden lg:inline">API:</span>
            <span className={healthStatus === 'healthy' ? 'text-emerald-400 font-medium' : healthStatus === 'unhealthy' ? 'text-red-400 font-medium' : 'text-amber-400'}>
              {healthLabel}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
