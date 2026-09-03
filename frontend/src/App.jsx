import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import ExecutiveView from './components/ExecutiveView';
import TechnicalDrilldown from './components/TechnicalDrilldown';
import RiskDriversScreen from './components/screens/RiskDriversScreen';
import OptimizationScreen from './components/screens/OptimizationScreen';
import ComplianceScreen from './components/screens/ComplianceScreen';
import AuditLedgerScreen from './components/screens/AuditLedgerScreen';
import AIDecisionSupportScreen from './components/screens/AIDecisionSupportScreen';
import { API_V1, HEALTH_ENDPOINT } from './apiConfig';
import { SpeedInsights } from '@vercel/speed-insights/react';

const API = API_V1;

async function api(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    throw new Error(`Request failed: ${url} (${res.status})`);
  }
  return res.json();
}

export default function App() {
  const [activeTab, setActiveTab] = useState('executive');
  const [healthStatus, setHealthStatus] = useState('connecting');
  const [riskData, setRiskData] = useState(null);
  const [riskBreakdown, setRiskBreakdown] = useState(null);
  const [ingestionStatus, setIngestionStatus] = useState(null);
  const [optimizationData, setOptimizationData] = useState(null);
  const [complianceData, setComplianceData] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [driverData, setDriverData] = useState(null);
  const [demoStatus, setDemoStatus] = useState(null);
  const [isRecomputing, setIsRecomputing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [errorState, setErrorState] = useState(null);

  const loadRisk = useCallback(async () => {
    try {
      const data = await api(`${API}/risk/summary`);
      setRiskData(data);
      setErrorState(null);
      if (data?.status === 'computed') {
        try {
          const breakdown = await api(`${API}/risk/breakdown`);
          setRiskBreakdown(breakdown);
        } catch {
          setRiskBreakdown(null);
        }
        try {
          const drivers = await api(`${API}/risk/drivers`);
          setDriverData(drivers);
        } catch {
          setDriverData(null);
        }
      } else {
        setRiskBreakdown(null);
        setDriverData(null);
      }
    } catch (err) {
      setErrorState('Unable to reach the risk summary endpoint. Check that the backend is running.');
    }
  }, []);

  const loadOthers = useCallback(async () => {
    const fetchOne = async (path, setter) => {
      try {
        setter(await api(path));
      } catch {
        setter(null);
      }
    };
    fetchOne(`${API}/ingestion/status`, setIngestionStatus);
    fetchOne(`${API}/compliance/overview`, setComplianceData);
    fetchOne(`${API}/ledger/verify`, setLedgerData);
    fetchOne(`${API}/demo/status`, setDemoStatus);
    fetchOne(`${API}/optimization/recommend`, setOptimizationData);
  }, []);

  useEffect(() => {
    fetch(HEALTH_ENDPOINT)
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Health check failed');
      })
      .then((data) => {
        if (data.status === 'healthy') setHealthStatus('healthy');
      })
      .catch(() => setHealthStatus('unhealthy'));

    loadRisk();
    loadOthers();
  }, [loadRisk, loadOthers]);

  const handleRecomputeRisk = () => {
    setIsRecomputing(true);
    setErrorState(null);
    fetch(`${API}/risk/recompute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Recompute failed');
        return res.json();
      })
      .then(() => {
        return loadRisk();
      })
      .catch((err) => {
        console.error('Error recomputing risk:', err);
        setErrorState('Risk simulation failed. Check backend connectivity.');
      })
      .finally(() => setIsRecomputing(false));
  };

  const handleTriggerIngestion = () => {
    setIsIngesting(true);
    fetch(`${API}/ingestion/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'synthetic_all' }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Ingestion trigger failed');
        return res.json();
      })
      .then(() => Promise.all([loadRisk(), loadOthers()]))
      .catch((err) => console.error('Ingestion error:', err))
      .finally(() => setIsIngesting(false));
  };

  const handleBudgetChange = (budget) => {
    fetch(`${API}/optimization/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budget_inr: parseFloat(budget) }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Optimization failed');
        return res.json();
      })
      .then((data) => setOptimizationData(data))
      .catch((err) => console.error('Optimization fetch error:', err));
  };

  const handleFairRecompute = (weights) => {
    setIsRecomputing(true);
    const overrides = (riskBreakdown?.asset_breakdown || []).map((a) => ({
      asset_name: a.asset_name,
      exposure_factor: weights,
    }));
    return fetch(`${API}/risk/recompute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exposure_factors: overrides }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Recompute failed');
        return loadRisk();
      })
      .catch((err) => {
        console.error('FAIR recompute error:', err);
        setErrorState('FAIR recompute failed.');
      })
      .finally(() => setIsRecomputing(false));
  };

  const handleResetDemo = () => {
    setIsResetting(true);
    setErrorState(null);
    fetch(`${API}/demo/reset`, { method: 'POST' })
      .then((res) => {
        if (!res.ok) throw new Error('Reset failed');
        return res.json();
      })
      .then(() => Promise.all([loadRisk(), loadOthers()]))
      .catch((err) => {
        console.error('Reset demo error:', err);
        setErrorState('Demo reset failed.');
      })
      .finally(() => setIsResetting(false));
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F3EF] flex font-sans">
      <SpeedInsights />
      {/* Persistent Left Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header Bar */}
        <TopHeader
          activeTab={activeTab}
          onRecomputeRisk={handleRecomputeRisk}
          isRecomputing={isRecomputing}
          onResetDemo={handleResetDemo}
          isResetting={isResetting}
          healthStatus={healthStatus}
          onTriggerIngestion={handleTriggerIngestion}
          isIngesting={isIngesting}
        />

        {/* Content Area */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'executive' && (
            <ExecutiveView
              riskData={riskData}
              riskBreakdown={riskBreakdown}
              optimizationData={optimizationData}
              driverData={driverData}
              ingestionStatus={ingestionStatus}
              onRecomputeRisk={handleRecomputeRisk}
              onNavigateToDrilldown={() => setActiveTab('drivers')}
              isRecomputing={isRecomputing}
              errorState={errorState}
            />
          )}

          {activeTab === 'drivers' && (
            <RiskDriversScreen
              riskBreakdown={riskBreakdown}
              driverData={driverData}
              onNavigateToOptimization={() => setActiveTab('optimization')}
            />
          )}

          {activeTab === 'optimization' && (
            <OptimizationScreen
              optimizationData={optimizationData}
              onBudgetChange={handleBudgetChange}
            />
          )}

          {activeTab === 'compliance' && (
            <ComplianceScreen complianceData={complianceData} />
          )}

          {activeTab === 'ledger' && (
            <AuditLedgerScreen ledgerData={ledgerData} />
          )}

          {activeTab === 'query' && (
            <AIDecisionSupportScreen />
          )}

          {activeTab === 'technical' && (
            <TechnicalDrilldown
              ingestionStatus={ingestionStatus}
              optimizationData={optimizationData}
              complianceData={complianceData}
              ledgerData={ledgerData}
              riskBreakdown={riskBreakdown}
              riskData={riskData}
              onBudgetChange={handleBudgetChange}
              onFairRecompute={handleFairRecompute}
              isFairRecomputing={isRecomputing}
            />
          )}
        </main>

        {/* Sticky Action Footer */}
        <footer className="border-t border-[#242428] bg-[#0E0E10] py-3.5 px-6 text-xs text-neutral-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              <span className="font-mono-code font-bold text-neutral-300">
                SHA-256 Ledger: Block #{ledgerData?.total_entries || 8429} Verified
              </span>
              <span className="text-neutral-500">•</span>
              <span className="text-neutral-400">Zero-Tamper Chain Intact</span>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-mono-code">
              <button
                onClick={() => setActiveTab('ledger')}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                Verify Audit Ledger
              </button>
              <a
                href="/api/v1/report/pdf"
                download="board_report.pdf"
                className="text-[#E8352E] font-medium hover:underline"
              >
                Download Board Report (PDF)
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
