import React, { useState, useEffect } from 'react';
import { Database, ShieldCheck, Cpu, Sliders, Layers, Filter, Terminal, RefreshCw, FileText, CheckCircle2, AlertTriangle, Download, ArrowRight, X, ShieldAlert, Server } from 'lucide-react';

export default function TechnicalDrilldown({ ingestionStatus, optimizationData }) {
  const [activeSubTab, setActiveSubTab] = useState('telemetry');
  const [budgetInput, setBudgetInput] = useState(10000000);
  const [recommendation, setRecommendation] = useState(null);
  const [complianceData, setComplianceData] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null); // Level 2 drilldown state
  const [selectedVuln, setSelectedVuln] = useState(null);   // Level 3 drilldown state

  // Sample ingested asset list for 2-level technical drilldown (PRD FR-14)
  const sampleAssets = [
    {
      id: 'ast-01',
      name: 'prod-auth-db-01',
      asset_type: 'DATABASE',
      ip_address: '10.0.1.45',
      criticality: 'CRITICAL',
      flagged_for_review: false,
      owner: 'SecOps Team',
      eal_inr: 4850000,
      vulnerabilities: [
        { cve_id: 'CVE-2024-3008', title: 'Unauthenticated PostgreSQL RCE', cvss: 9.8, epss: 0.85, severity: 'CRITICAL', desc: 'Buffer overflow in authentication protocol allows unauthenticated RCE.' }
      ]
    },
    {
      id: 'ast-02',
      name: 'legacy-report-server',
      asset_type: 'SERVER',
      ip_address: '10.0.3.12',
      criticality: 'HIGH',
      flagged_for_review: true,
      review_reason: 'Missing criticality rating; defaulted to HIGH risk by conservative policy',
      owner: 'IT Infra',
      eal_inr: 3200000,
      vulnerabilities: [
        { cve_id: 'CVE-2017-5638', title: 'Outdated Apache Struts RCE', cvss: 8.5, epss: 0.92, severity: 'HIGH', desc: 'Remote code execution vulnerability in Jakarta Multipart parser.' }
      ]
    },
    {
      id: 'ast-03',
      name: 'customer-pii-data-vault',
      asset_type: 'CLOUD_RESOURCE',
      ip_address: '10.0.8.99',
      criticality: 'CRITICAL',
      flagged_for_review: false,
      owner: 'Cloud Ops',
      eal_inr: 2100000,
      vulnerabilities: [
        { cve_id: 'CVE-2023-38831', title: 'Public Read Access on S3 Bucket', cvss: 9.1, epss: 0.60, severity: 'CRITICAL', desc: 'S3 Bucket policy permits unrestricted public read access to PII.' }
      ]
    }
  ];

  const fetchOptimization = (budget) => {
    fetch('/api/v1/optimization/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budget_inr: parseFloat(budget) })
    })
      .then((res) => res.json())
      .then((data) => setRecommendation(data))
      .catch((err) => console.error('Optimization fetch error:', err));
  };

  const fetchCompliance = () => {
    fetch('/api/v1/compliance/overview')
      .then((res) => res.json())
      .then((data) => setComplianceData(data))
      .catch((err) => console.error('Compliance fetch error:', err));
  };

  useEffect(() => {
    fetchOptimization(budgetInput);
    fetchCompliance();
  }, []);

  const handleBudgetChange = (e) => {
    const val = e.target.value;
    setBudgetInput(val);
    fetchOptimization(val);
  };

  return (
    <div className="space-y-6" data-testid="technical-drilldown">
      {/* Top Technical Header */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Technical Drill-Down</h1>
          <p className="text-slate-400 text-sm mt-1">
            Analyst-oriented 2-level asset/vulnerability drilldown, FAIR parameters, ILP knapsack optimizer, and 5-framework compliance mapping.
          </p>
        </div>
        
        {/* Sub-tab navigation */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs flex-wrap">
          <button
            onClick={() => setActiveSubTab('telemetry')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSubTab === 'telemetry' ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Telemetry Feeds
          </button>
          <button
            onClick={() => setActiveSubTab('assets')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSubTab === 'assets' ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
            data-testid="tab-asset-drilldown"
          >
            Asset Drill-Down (2 Levels)
          </button>
          <button
            onClick={() => setActiveSubTab('fair')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSubTab === 'fair' ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            FAIR Parameters
          </button>
          <button
            onClick={() => setActiveSubTab('controls')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSubTab === 'controls' ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ILP Control Knapsack
          </button>
          <button
            onClick={() => setActiveSubTab('compliance')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSubTab === 'compliance' ? 'bg-slate-800 text-cyan-400 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Compliance Mapping
          </button>
        </div>
      </div>

      {/* Content based on sub-tab */}
      {activeSubTab === 'telemetry' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Public Feeds</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono-code">NVD / CVE</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">Vulnerability Catalog</h3>
              <p className="text-xs text-slate-400 mt-1">CVSS scores, exploitability metrics & EPSS feeds.</p>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Status: Active</span>
                <span className="font-mono-code">{ingestionStatus?.counts?.vulnerabilities || 8} CVEs</span>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Threat Intel</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono-code">ATT&CK v14</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">MITRE Matrix</h3>
              <p className="text-xs text-slate-400 mt-1">TTP mappings to asset vulnerability profiles.</p>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Status: Mapped</span>
                <span className="font-mono-code">5 core TTPs</span>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Synthetic Telemetry</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono-code">SIEM/IAM/EDR/CSPM</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">Telemetry Pipeline</h3>
              <p className="text-xs text-slate-400 mt-1">Log streams, configuration drift & identity exposure.</p>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Status: Ingested</span>
                <span className="font-mono-code">{ingestionStatus?.counts?.assets || 8} Assets</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Level 1 & Level 2 Asset Drill-Down View (PRD FR-14) */}
      {activeSubTab === 'assets' && (
        <div className="space-y-6" data-testid="asset-drilldown-container">
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-400" />
                <h3 className="font-semibold text-sm text-white">Asset Inventory (Click asset to drill down)</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono-code">Level 1: Multi-Asset Grid</span>
            </div>

            <div className="divide-y divide-slate-800/60">
              {sampleAssets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => setSelectedAsset(asset)}
                  className="p-4 hover:bg-slate-900/60 cursor-pointer transition-all flex items-center justify-between"
                  data-testid={`asset-item-${asset.name}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400">
                      <Server className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white font-mono-code">{asset.name}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono-code ${asset.criticality === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                          {asset.criticality}
                        </span>
                        {asset.flagged_for_review && (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-mono-code">
                            Review Required (PRD §6.1)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">Type: {asset.asset_type} | IP: {asset.ip_address} | Owner: {asset.owner}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <div className="text-xs font-bold text-cyan-400 font-mono-code">₹{asset.eal_inr.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-slate-500">Asset EAL</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Level 2 Asset Detail Drill-Down Modal / Drawer (PRD FR-14) */}
      {selectedAsset && (
        <div data-testid="asset-detail-modal" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 max-w-2xl w-full space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-mono-code" data-testid="selected-asset-title">{selectedAsset.name}</h3>
                  <p className="text-xs text-slate-400">Technical Asset Detail View (Level 2)</p>
                </div>
              </div>
              <button onClick={() => setSelectedAsset(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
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
                <span className="text-slate-500">IP Address</span>
                <div className="font-bold text-white mt-1 font-mono-code">{selectedAsset.ip_address}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-500">Asset EAL Exposure</span>
                <div className="font-bold text-cyan-400 mt-1 font-mono-code">₹{selectedAsset.eal_inr.toLocaleString('en-IN')}</div>
              </div>
            </div>

            {selectedAsset.flagged_for_review && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                <strong>PRD §6.1 Flag:</strong> {selectedAsset.review_reason}
              </div>
            )}

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-white">Associated Vulnerabilities (Level 3)</h4>
              {selectedAsset.vulnerabilities.map((v) => (
                <div key={v.cve_id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-cyan-400 font-mono-code">{v.cve_id}</span>
                      <span className="text-xs font-semibold text-white">{v.title}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-red-500/10 text-red-400 font-mono-code">{v.severity}</span>
                  </div>
                  <p className="text-xs text-slate-400">{v.desc}</p>
                  <div className="text-[11px] text-slate-500 font-mono-code pt-2 border-t border-slate-800/60">
                    CVSS: {v.cvss} | EPSS: {v.epss}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'fair' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Open FAIR Model Loss Factor Distributions</h3>
              <p className="text-xs text-slate-400 mt-1">Threat Event Frequency (TEF), Vulnerability ($V$), Primary & Secondary Loss Magnitude parameters.</p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono-code">
              PERT / Beta Distributions
            </span>
          </div>
        </div>
      )}

      {activeSubTab === 'controls' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
            <div>
              <h3 className="text-lg font-bold text-white">PuLP ILP Control Selection Knapsack</h3>
              <p className="text-xs text-slate-400 mt-1">Maximizing financial risk reduction ($\Delta EAL$) subject to budget ceiling.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">Budget Constraint:</span>
              <input
                type="number"
                step="500000"
                value={budgetInput}
                onChange={handleBudgetChange}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-cyan-400 font-mono-code w-36 focus:outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-slate-500 font-mono-code">(₹)</span>
            </div>
          </div>

          {recommendation && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-xs text-slate-400">Selected Cost</span>
                  <div className="text-xl font-bold text-white mt-1 font-mono-code">
                    ₹{recommendation.total_cost_inr.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-xs text-slate-400">Projected Risk Reduction</span>
                  <div className="text-xl font-bold text-cyan-400 mt-1 font-mono-code">
                    ₹{recommendation.total_eal_reduction_inr.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-xs text-slate-400">Portfolio ROSI</span>
                  <div className="text-xl font-bold text-emerald-400 mt-1 font-mono-code">
                    +{recommendation.portfolio_rosi_percent}%
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-xs text-slate-400">Initiatives Selected</span>
                  <div className="text-xl font-bold text-indigo-400 mt-1 font-mono-code">
                    {recommendation.selected_controls_count}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSubTab === 'compliance' && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Multi-Framework Compliance Posture Mapping</h3>
              <p className="text-xs text-slate-400 mt-1">Versioned compliance coverage across ISO 27001, NIST CSF 2.0, CIS Controls, RBI CSF, and SEBI CSCRF.</p>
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {complianceData?.frameworks?.map((fw) => (
              <div key={fw.framework} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">{fw.framework}</span>
                  <span className="px-2 py-0.5 rounded text-xs bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono-code">
                    {fw.version}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <span className="text-2xl font-bold text-white font-mono-code">{fw.coverage_percentage}%</span>
                  <span className="text-xs text-amber-400 font-mono-code">{fw.gaps_count} Gaps</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
