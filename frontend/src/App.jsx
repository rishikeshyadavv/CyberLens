import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import ExecutiveView from './components/ExecutiveView';
import TechnicalDrilldown from './components/TechnicalDrilldown';

const API = '/api/v1';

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
    fetch('/health')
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
    // Apply the edited 5-weight Exposure Factor to every asset and recompute.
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        healthStatus={healthStatus}
        isResetting={isResetting}
        onResetDemo={handleResetDemo}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'executive' ? (
          <ExecutiveView
            riskData={riskData}
            riskBreakdown={riskBreakdown}
            driverData={driverData}
            onRecomputeRisk={handleRecomputeRisk}
            isRecomputing={isRecomputing}
            errorState={errorState}
          />
        ) : (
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

      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CyberLens Quantified Risk Management Platform &copy; 2026</span>
          <span className="font-mono-code">Open FAIR Standard • PuLP ILP Optimizer • Zero-Hallucination Query Engine</span>
        </div>
      </footer>
    </div>
  );
}
