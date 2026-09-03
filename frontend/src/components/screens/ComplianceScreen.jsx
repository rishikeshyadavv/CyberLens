import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  Info,
  ChevronDown,
  ChevronRight
} from 'lucide-react';

function CircularProgress({ percentage, color = '#22C55E' }) {
  const radius = 32;
  const stroke = 5;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="rotate-[-90deg]">
        <circle
          stroke="#242428"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke={color}
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset }}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <span className="absolute font-bold text-xs text-white font-mono-num">
        {percentage}%
      </span>
    </div>
  );
}

export default function ComplianceScreen({ complianceData }) {
  const [activeFramework, setActiveFramework] = useState('SEBI CSCRF 2023');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const frameworks = [
    {
      id: 'iso27001',
      name: 'ISO/IEC 27001:2022',
      version: '2022',
      revision: 'Oct 2022 Mandate',
      coverage: 88,
      met: 82,
      partial: 7,
      gaps: 4,
      color: '#22C55E',
    },
    {
      id: 'nistcsf',
      name: 'NIST CSF 2.0',
      version: '2.0',
      revision: 'Feb 2024 (Govern/Protect)',
      coverage: 76,
      met: 81,
      partial: 18,
      gaps: 7,
      color: '#F59E0B',
    },
    {
      id: 'cisv8',
      name: 'CIS Controls v8.1',
      version: 'v8.1',
      revision: 'IG1 / IG2 Benchmark',
      coverage: 91,
      met: 139,
      partial: 11,
      gaps: 3,
      color: '#22C55E',
    },
    {
      id: 'rbicsf',
      name: 'RBI CSF 2023',
      version: '2023',
      revision: 'Scheduled Commercial Banks',
      coverage: 72,
      met: 54,
      partial: 12,
      gaps: 9,
      color: '#F59E0B',
    },
    {
      id: 'sebicsf',
      name: 'SEBI CSCRF 2023',
      version: '2023',
      revision: 'Oct 2023 Gazette Mandate',
      coverage: 65,
      met: 48,
      partial: 14,
      gaps: 12,
      color: '#E8352E',
    },
  ];

  const requirementsList = [
    {
      id: 'SEBI-CSCRF-4.2',
      title: 'Automated Asset Discovery & Continuous Shadow IT Detection',
      mappedControl: 'SEC-02: Next-Gen XDR & EDR',
      riskImpact: '₹2,40,00,000',
      status: 'GAP',
      evidence: 'Missing AWS CloudTrail log feed on legacy VPC',
      verified: false,
    },
    {
      id: 'SEBI-CSCRF-7.1',
      title: 'Mandatory 6-Hour Cyber Incident Disclosure & CERT-In Feed',
      mappedControl: 'SEC-04: Automated DB Patching & Incident Hooks',
      riskImpact: '₹1,85,00,000',
      status: 'PARTIAL',
      evidence: 'AWS Security Hub configured; webhook connector pending test',
      verified: false,
    },
    {
      id: 'SEBI-CSCRF-9.3',
      title: 'Immutable Offline Backup Chain & RTO < 2 Hours',
      mappedControl: 'SEC-01: Privileged Access & S3 Vault Lock',
      riskImpact: '₹95,00,000',
      status: 'MET',
      evidence: 'SHA-256 Hash Chain Verified on AWS S3 Glacier Vault',
      verified: true,
    },
    {
      id: 'SEBI-CSCRF-11.4',
      title: 'Multi-Factor Authentication on All Bastions & Admin Logins',
      mappedControl: 'SEC-05: Hardware MFA (FIDO2 Keys)',
      riskImpact: '₹1,10,00,000',
      status: 'MET',
      evidence: 'Okta Directory MFA policy active with WebAuthn enforcement',
      verified: true,
    },
    {
      id: 'SEBI-CSCRF-14.1',
      title: 'Third-Party API & Supply-Chain Vulnerability Scanning',
      mappedControl: 'SEC-03: CSPM & CIEM',
      riskImpact: '₹1,40,00,000',
      status: 'PARTIAL',
      evidence: 'GitHub Dependabot enabled; Vendor portal pending telemetry',
      verified: false,
    },
  ];

  const filteredReqs = requirementsList.filter((r) => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  const exportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Requirement ID,Title,Mapped Control,Risk Impact (INR),Status,Evidence']
        .concat(
          requirementsList.map(
            (r) => `"${r.id}","${r.title}","${r.mappedControl}","${r.riskImpact}","${r.status}","${r.evidence}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `compliance_evidence_${activeFramework.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Framework Cards Grid */}
      <div>
        <div className="text-[11px] text-[#E8352E] font-bold uppercase tracking-wider mb-2">
          ● MANDATORY REGULATORY FRAMEWORKS & DEFENSE BENCHMARKS
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {frameworks.map((fw) => {
            const isSelected = activeFramework === fw.name;
            return (
              <div
                key={fw.id}
                onClick={() => setActiveFramework(fw.name)}
                className={`cyber-card p-4 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[#E8352E] bg-[#18181C] shadow-md'
                    : 'hover:border-neutral-600'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0 pr-2">
                    <h3 className="text-xs font-bold text-white truncate">{fw.name}</h3>
                    <div className="text-[10px] text-neutral-400 mt-0.5">{fw.revision}</div>
                  </div>
                  <CircularProgress percentage={fw.coverage} color={fw.color} />
                </div>

                <div className="mt-3 pt-3 border-t border-[#242428] flex items-center justify-between text-[11px]">
                  <span className="text-neutral-300 font-mono-code">
                    {fw.met} Met • <strong className="text-[#E8352E]">{fw.gaps} Gaps</strong>
                  </span>
                  <span className="text-[10px] text-[#E8352E] font-medium hover:underline">
                    View Gaps →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Requirements Drill-down & Evidence Table */}
      <div className="cyber-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#242428]">
          <div>
            <div className="text-[11px] text-[#E8352E] font-bold uppercase tracking-wider">
              ● REQUIREMENT BREAKDOWN & EVIDENCE MAPPING
            </div>
            <h3 className="text-sm font-bold text-white">
              {activeFramework} — Individual Requirement Control Cross-Walk
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Status filters */}
            <div className="flex items-center gap-1 bg-[#101012] border border-[#242428] p-1 rounded">
              {['ALL', 'MET', 'PARTIAL', 'GAP'].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    statusFilter === s
                      ? 'bg-[#1C1C20] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Export CSV Button */}
            <button
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#18181B] border border-[#2A2A30] text-xs text-neutral-200 hover:text-white hover:border-[#E8352E] transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Export CSV Evidence</span>
            </button>
          </div>
        </div>

        {/* Requirements Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#242428] text-[10px] uppercase tracking-wider text-neutral-400">
                <th className="py-2.5 px-3">Requirement ID & Title</th>
                <th className="py-2.5 px-3">Mapped Security Control</th>
                <th className="py-2.5 px-3 text-right">Risk Impact (₹)</th>
                <th className="py-2.5 px-2 text-center">Status</th>
                <th className="py-2.5 px-3">Telemetry / Verification Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C20]">
              {filteredReqs.map((req) => {
                const statusBadge =
                  req.status === 'MET' ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 font-mono-code">
                      MET
                    </span>
                  ) : req.status === 'PARTIAL' ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/30 font-mono-code">
                      PARTIAL
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E8352E]/10 text-[#E8352E] border border-[#E8352E]/30 font-mono-code">
                      GAP
                    </span>
                  );

                return (
                  <tr key={req.id} className="hover:bg-[#121214] transition-colors">
                    <td className="py-3.5 px-3 max-w-sm">
                      <div className="font-mono-code font-bold text-white text-[11px]">
                        {req.id}
                      </div>
                      <div className="text-neutral-300 text-xs mt-0.5">{req.title}</div>
                    </td>

                    <td className="py-3.5 px-3 text-neutral-300 font-medium">
                      {req.mappedControl}
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono-num font-bold text-white">
                      {req.riskImpact}
                    </td>

                    <td className="py-3.5 px-2 text-center">{statusBadge}</td>

                    <td className="py-3.5 px-3 text-xs text-neutral-400">
                      <div className="flex items-center gap-1.5">
                        {req.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                        )}
                        <span>{req.evidence}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Regulatory Disclaimer Banner */}
        <div className="p-3 rounded bg-[#101012] border border-[#242428] flex items-start gap-2.5 text-[11px] text-neutral-400">
          <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
          <span>
            <strong>Audit & Compliance Notice:</strong> CyberLens maps telemetry and automated controls to support evidentiary readiness for regulatory audits (ISO, NIST, CIS, RBI, SEBI). CyberLens does not issue official compliance certifications.
          </span>
        </div>
      </div>
    </div>
  );
}
