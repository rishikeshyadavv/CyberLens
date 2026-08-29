import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ExecutiveView from './components/ExecutiveView';
import TechnicalDrilldown from './components/TechnicalDrilldown';

export default function App() {
  const [activeTab, setActiveTab] = useState('executive');
  const [healthStatus, setHealthStatus] = useState('connecting');
  const [riskData, setRiskData] = useState(null);
  const [ingestionStatus, setIngestionStatus] = useState(null);
  const [optimizationData, setOptimizationData] = useState(null);
  const [isRecomputing, setIsRecomputing] = useState(false);

  const fetchRiskSummary = () => {
    fetch('/api/v1/risk/summary')
      .then((res) => res.json())
      .then((data) => setRiskData(data))
      .catch((err) => console.log('Risk summary fetch error:', err));
  };

  const fetchIngestionStatus = () => {
    fetch('/api/v1/ingestion/status')
      .then((res) => res.json())
      .then((data) => setIngestionStatus(data))
      .catch((err) => console.log('Ingestion status fetch error:', err));
  };

  useEffect(() => {
    fetch('/health')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Health check failed');
      })
      .then((data) => {
        if (data.status === 'healthy') {
          setHealthStatus('healthy');
        }
      })
      .catch(() => setHealthStatus('unhealthy'));

    fetchRiskSummary();
    fetchIngestionStatus();
  }, []);

  const handleRecomputeRisk = () => {
    setIsRecomputing(true);
    fetch('/api/v1/risk/recompute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => res.json())
      .then((data) => {
        setRiskData({
          eal_inr: data.eal_inr,
          var_95_inr: data.var_95_inr,
          rosi: data.rosi,
          currency: data.currency,
          confidence: data.confidence,
          computed_at: data.computed_at,
          status: 'computed',
        });
        setIsRecomputing(false);
      })
      .catch((err) => {
        console.error('Error recomputing risk:', err);
        setIsRecomputing(false);
      });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} healthStatus={healthStatus} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'executive' ? (
          <ExecutiveView
            riskData={riskData}
            onRecomputeRisk={handleRecomputeRisk}
            isRecomputing={isRecomputing}
          />
        ) : (
          <TechnicalDrilldown
            ingestionStatus={ingestionStatus}
            optimizationData={optimizationData}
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
