import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import App from './App';

// Mock fetch globally
global.fetch = vi.fn((url) => {
  if (url === '/health') {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ status: 'healthy', service: 'CyberLens API', version: '0.1.0' }),
    });
  }
  if (url === '/api/v1/risk/summary') {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        eal_inr: 12500000.0,
        var_95_inr: 45000000.0,
        rosi: 150.0,
        currency: 'INR',
        computed_at: new Date().toISOString(),
        confidence: 'REDUCED_CONFIDENCE',
        status: 'computed',
        total_assets: 8
      }),
    });
  }
  if (url === '/api/v1/ingestion/status') {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ status: 'active', counts: { assets: 8, vulnerabilities: 8, controls: 4 } }),
    });
  }
  if (url === '/api/v1/optimization/recommend') {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        budget_inr: 10000000.0,
        total_cost_inr: 7000000.0,
        total_eal_reduction_inr: 5000000.0,
        portfolio_rosi_percent: 150.0,
        selected_controls_count: 2,
        selected_controls: [],
        unselected_controls: [],
        solver_status: 'Optimal'
      }),
    });
  }
  if (url === '/api/v1/compliance/overview') {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        frameworks: [
          { framework: 'ISO/IEC 27001:2022', version: '2022', revision_date: '2022-10-25', coverage_percentage: 75.0, gaps_count: 1 }
        ],
        status: 'active'
      }),
    });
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

    // Click Asset Drill-Down Sub-tab
    const assetSubTab = screen.getByTestId('tab-asset-drilldown');
    fireEvent.click(assetSubTab);

    // Click Level 1 Asset prod-auth-db-01
    const assetItem = screen.getByTestId('asset-item-prod-auth-db-01');
    fireEvent.click(assetItem);

    // Verify Level 2 Asset Detail Modal opens without leaving the app (PRD FR-14)
    expect(await screen.findByTestId('asset-detail-modal')).toBeInTheDocument();
    expect(screen.getByTestId('selected-asset-title')).toHaveTextContent('prod-auth-db-01');
  });
});
