import React from 'react';
import { Shield, BarChart3, Database, Cpu, Settings, Activity } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, healthStatus }) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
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
            <p className="text-xs text-slate-400 hidden sm:block">Quantitative Cyber Risk & Budget Optimizer</p>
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
            Executive View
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
            Technical Drill-down
          </button>
        </div>

        {/* System Health Badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
            <Activity className={`w-3.5 h-3.5 ${healthStatus === 'healthy' ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
            <span className="hidden md:inline">API:</span>
            <span className={healthStatus === 'healthy' ? 'text-emerald-400 font-medium' : 'text-amber-400'}>
              {healthStatus === 'healthy' ? 'Connected' : 'Connecting...'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
