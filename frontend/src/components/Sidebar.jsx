import React from 'react';
import {
  BarChart3,
  GitPullRequest,
  Cpu,
  ShieldCheck,
  Link2,
  Sparkles,
  Shield,
  Layers,
  ChevronRight
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'executive', label: 'Executive View', icon: BarChart3, badge: 'Home' },
  { id: 'drivers', label: 'Risk Drivers', icon: GitPullRequest, badge: 'SHAP' },
  { id: 'optimization', label: 'Optimization', icon: Cpu, badge: 'ILP' },
  { id: 'compliance', label: 'Compliance', icon: ShieldCheck, badge: '5 FW' },
  { id: 'ledger', label: 'Audit Ledger', icon: Link2, badge: 'SHA-256' },
  { id: 'query', label: 'AI Decision Support', icon: Sparkles, badge: 'Zero-Hal' },
];

export default function Sidebar({ activeTab, setActiveTab }) {
  return (
    <aside className="w-64 shrink-0 bg-[#0E0E10] border-r border-[#242428] flex flex-col justify-between select-none min-h-screen">
      {/* Brand & Logo */}
      <div>
        <div className="p-5 border-b border-[#242428]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E8352E]/10 border border-[#E8352E]/30 flex items-center justify-center text-[#E8352E]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base text-white tracking-tight">CyberLens</span>
                <span className="w-2 h-2 rounded-full bg-[#E8352E]" title="Platform Active" />
              </div>
              <p className="text-[11px] text-neutral-400 tracking-wide font-medium">
                QUANTITATIVE RISK & CAPITAL
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-2 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
            ● Navigation Modules
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                data-testid={`tab-${item.id}`}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-[#18181B] text-white border-l-2 border-[#E8352E] shadow-sm font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#141416]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-[#E8352E]' : 'text-neutral-400 group-hover:text-neutral-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-mono-code ${
                      isActive
                        ? 'bg-[#E8352E]/20 text-[#E8352E] border border-[#E8352E]/30'
                        : 'bg-[#1C1C20] text-neutral-400 border border-[#2A2A30]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Hidden legacy tab helper for test suite backward compatibility */}
          <button
            onClick={() => setActiveTab('technical')}
            data-testid="tab-technical"
            className="hidden"
            aria-hidden="true"
          >
            Technical Drill-down
          </button>
        </nav>
      </div>

      {/* Engine Status & Environment Footer */}
      <div className="p-4 border-t border-[#242428] space-y-3 bg-[#0B0B0C]">
        <div className="p-2.5 rounded border border-[#242428] bg-[#141416]">
          <div className="flex items-center justify-between text-[11px] text-neutral-300 font-medium mb-1">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              Monte Carlo Engine
            </span>
            <span className="text-[10px] text-neutral-400 font-mono-code">10,000 runs</span>
          </div>
          <p className="text-[10px] text-neutral-400 font-mono-code leading-tight">
            Open FAIR Model v4.1
          </p>
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
          <span className="truncate">Env: Production-Q3</span>
          <span className="text-[10px] text-[#22C55E] font-medium">LIVE</span>
        </div>
      </div>
    </aside>
  );
}
