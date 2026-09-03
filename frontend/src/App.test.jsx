import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import App from './App';

// Mock fetch globally
global.fetch = vi.fn((url) => {
  const json = (data) => Promise.resolve({ ok: true, json: () => Promise.resolve(data) });

  if (url === '/health') {
    return json({ status: 'healthy', service: 'CyberLens API', version: '0.1.0' });
  }
  if (url === '/api/v1/risk/summary') {
    return json({
      eal_inr: 12500000.0,
      var_95_inr: 45000000.0,
      rosi: 0.0,
      currency: 'INR',
      computed_at: new Date().toISOString(),
      confidence: 'REDUCED_CONFIDENCE',
      status: 'computed',
      total_assets: 8,
      total_vulnerabilities: 8,
    });
  }
  if (url === '/api/v1/risk/breakdown') {
    return json({
      computed_at: new Date().toISOString(),
      confidence: 'REDUCED_CONFIDENCE',
      asset_breakdown: [
        { asset_id: 'a1', asset_name: 'prod-auth-db-01', asset_type: 'DATABASE', business_unit: 'Cloud & Data Ops', criticality: 'CRITICAL', flagged_for_review: false, eal_inr: 4850000, vulnerabilities_count: 1, threat_event_frequency: 12.5, vulnerability_likelihood: 0.85, susceptibility: 0.4, single_loss_expectancy_inr: 4000000, exposure_factor_composite: 0.45 },
        { asset_id: 'a2', asset_name: 'legacy-report-server', asset_type: 'SERVER', business_unit: 'Core Infra', criticality: 'HIGH', flagged_for_review: true, eal_inr: 3200000, vulnerabilities_count: 1, threat_event_frequency: 8.0, vulnerability_likelihood: 0.92, susceptibility: 0.5, single_loss_expectancy_inr: 2500000, exposure_factor_composite: 0.5 },
      ],
    });
  }
  if (url === '/api/v1/risk/drivers') {
    return json({
      attribution_available: true,
      model: 'GradientBoostingRegressor + SHAP',
      global_importance: [{ driver: 'criticality', label: 'Asset criticality', importance: 1.0, pct: 100 }],
      message: 'Attribution is a read-only explanation.',
    });
  }
  if (url === '/api/v1/ingestion/status') {
    return json({ status: 'active', counts: { assets: 8, vulnerabilities: 8, controls: 4 } });
  }
  if (url === '/api/v1/optimization/recommend') {
    return json({
      budget_inr: 10000000.0,
      total_cost_inr: 7000000.0,
      total_eal_reduction_inr: 5000000.0,
      portfolio_net_benefit_inr: 1200000.0,
      portfolio_rosi_percent: 150.0,
      selected_controls_count: 2,
      selected_controls: [{ id: 'c1', name: 'MFA', category: 'IAM', cost_inr: 2500000, net_benefit_inr: 3500000, benefit_to_cost_ratio: 2.4 }],
      unselected_controls: [],
      solver_status: 'Optimal',
      disclaimer: 'Scenario estimate.',
    });
  }
  if (url === '/api/v1/compliance/overview') {
    return json({
      frameworks: [
        { framework: 'ISO/IEC 27001:2022', version: '2022', revision_date: '2022-10-25', coverage_percentage: 75.0, mapped_count: 3, partially_mapped_count: 1, gaps_count: 4 },
      ],
      status: 'active',
      disclaimer: 'Maps & supports evidence collection, not certification.',
    });
  }
  if (url === '/api/v1/ledger/verify') {
    return json({
      chain_valid: true,
      total_entries: 1,
      valid_entries: 1,
      integrity: 'INTACT',
      entries: [{ entry_id: 'e1', entry_type: 'demo_reset', valid: true, block_hash: 'abc123' }],
    });
  }
  if (url === '/api/v1/demo/status') {
    return json({ assets: 8, vulnerabilities: 8, controls: 4, identities: 2 });
  }
  return Promise.reject(new Error('Unknown URL'));
});

describe('CyberLens Dashboard App', () => {
  it('renders executive view by default with reduced-confidence warning banner', async () => {
    render(<App />);
    expect(screen.getByText(/Executive Risk Overview/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Expected Annual Loss/i).length).toBeGreaterThan(0);

    // Verify rendering of REDUCED_CONFIDENCE state (PRD §10 requirement)
    const confidenceBadge = await screen.findByTestId('confidence-badge');
    expect(confidenceBadge).toHaveTextContent('REDUCED_CONFIDENCE');
    expect(screen.getByTestId('reduced-confidence-banner')).toBeInTheDocument();
  });

  it('renders permission-denied state when restricted admin action is clicked', async () => {
    render(<App />);
    const adminBtn = screen.getByTestId('admin-settings-btn');
    fireEvent.click(adminBtn);

    // Verify rendering of Permission-Denied state (PRD §10 requirement)
    expect(await screen.findByTestId('permission-denied-modal')).toBeInTheDocument();
    expect(screen.getByText(/Permission Denied \(FR-16\)/i)).toBeInTheDocument();
  });

  it('navigates to technical drill-down and reaches individual asset details', async () => {
    render(<App />);
    const techTab = screen.getByTestId('tab-technical');
    fireEvent.click(techTab);

    expect(screen.getByRole('heading', { name: /Technical Drill-Down/i })).toBeInTheDocument();

    // Click Asset Drill-Down Sub-tab (default)
    const assetSubTab = screen.getByTestId('tab-asset-drilldown');
    fireEvent.click(assetSubTab);

    // Wait for real breakdown asset to appear
    const assetItem = await screen.findByTestId('asset-item-prod-auth-db-01');
    fireEvent.click(assetItem);

    // Verify Level 2 Asset Detail Modal opens without leaving the app (PRD FR-14)
    expect(await screen.findByTestId('asset-detail-modal')).toBeInTheDocument();
    expect(screen.getByTestId('selected-asset-title')).toHaveTextContent('prod-auth-db-01');
  });

  it('shows the driver-attribution panel from backend SHAP data', async () => {
    render(<App />);
    expect(await screen.findByText('Risk-Driver Attribution')).toBeInTheDocument();
    expect(screen.getAllByText(/Asset criticality/).length).toBeGreaterThan(0);
  });

  it('renders the interactive 3D Risk Topology network view', async () => {
    render(<App />);
    const techTab = screen.getByTestId('tab-technical');
    fireEvent.click(techTab);

    const topologySubTab = screen.getByTestId('tab-3d-topology');
    fireEvent.click(topologySubTab);

    expect(await screen.findByTestId('3d-topology-container')).toBeInTheDocument();
    expect(screen.getByText('3D Risk Topology Network')).toBeInTheDocument();
  });

  it('navigates across all 6 dedicated Stitch screens', async () => {
    render(<App />);

    // 1. Risk Drivers (SHAP)
    const driversTab = screen.getByTestId('tab-drivers');
    fireEvent.click(driversTab);
    expect(await screen.findByText(/Asset Inventory & SHAP Attribution/i)).toBeInTheDocument();
    expect(screen.getByText(/Threat Event Frequency/i)).toBeInTheDocument();

    // 2. Optimization (ILP Knapsack)
    const optTab = screen.getByTestId('tab-optimization');
    fireEvent.click(optTab);
    expect(await screen.findByText(/Security Capital Allocation/i)).toBeInTheDocument();
    expect(screen.getByText(/Efficient Frontier/i)).toBeInTheDocument();

    // 3. Compliance Mapping
    const compTab = screen.getByTestId('tab-compliance');
    fireEvent.click(compTab);
    expect(await screen.findByText(/ISO\/IEC 27001:2022/i)).toBeInTheDocument();
    expect(screen.getAllByText(/SEBI CSCRF 2023/i).length).toBeGreaterThan(0);

    // 4. Audit Ledger
    const ledgerTab = screen.getByTestId('tab-ledger');
    fireEvent.click(ledgerTab);
    expect(await screen.findByText(/Full Hash Chain Integrity/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verify Full Chain/i })).toBeInTheDocument();

    // 5. AI Decision Support (NL Query)
    const queryTab = screen.getByTestId('tab-query');
    fireEvent.click(queryTab);
    expect(await screen.findByText(/Zero-Hallucination Guardrail Active/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulate What-If Scenario/i)).toBeInTheDocument();
  });
});

