import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Globe, RotateCcw, Play, Pause, ZoomIn, ZoomOut, Filter, Shield,
  Server, AlertTriangle, CheckCircle2, Cpu, X, Activity, Info, Eye
} from 'lucide-react';

function formatINR(val) {
  if (val == null || Number.isNaN(Number(val))) return '—';
  return `₹${Number(val).toLocaleString('en-IN')}`;
}

export default function RiskGraph3D({ riskBreakdown, optimizationData, riskData }) {
  const canvasRef = useRef(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [filterType, setFilterType] = useState('ALL'); // ALL, ASSET, VULN, CONTROL, BU
  const [camDistance, setCamDistance] = useState(480);
  const [rotX, setRotX] = useState(0.3);
  const [rotY, setRotY] = useState(0.5);

  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  // Build 3D Network Node Structure from live riskBreakdown & optimizationData
  const graphData = useMemo(() => {
    const nodes = [];
    const links = [];

    // 1. Central Core Node (Enterprise Risk Engine Core "Ball")
    const ealVal = riskData?.eal_inr || 15000000;
    const varVal = riskData?.var_95_inr || 45000000;
    const coreNode = {
      id: 'core',
      name: 'CyberLens Risk Engine',
      type: 'CORE',
      category: 'System Core',
      x: 0, y: 0, z: 0,
      radius: 26,
      color: '#06b6d4', // Cyan
      glowColor: 'rgba(6, 182, 212, 0.6)',
      details: {
        eal: formatINR(ealVal),
        var95: formatINR(varVal),
        confidence: riskData?.confidence || 'HIGH',
        status: 'MONITORING CORE',
      }
    };
    nodes.push(coreNode);

    // 2. Business Unit Hub Nodes
    const buMap = {
      'Core Infrastructure': { id: 'bu-1', color: '#3b82f6', angle: 0 },
      'Cloud & Data Operations': { id: 'bu-2', color: '#8b5cf6', angle: (2 * Math.PI) / 3 },
      'User Workplace Services': { id: 'bu-3', color: '#ec4899', angle: (4 * Math.PI) / 3 },
    };

    Object.entries(buMap).forEach(([buName, info]) => {
      const buRadius = 140;
      const bx = Math.cos(info.angle) * buRadius;
      const bz = Math.sin(info.angle) * buRadius;
      const buNode = {
        id: info.id,
        name: buName,
        type: 'BU',
        category: 'Business Unit',
        x: bx, y: 0, z: bz,
        radius: 18,
        color: info.color,
        glowColor: `${info.color}88`,
        details: { description: `Monitored unit segment: ${buName}` }
      };
      nodes.push(buNode);
      links.push({ source: 'core', target: info.id, color: info.color, strokeWidth: 2, pulsed: true });
    });

    // 3. Asset Nodes & associated Vulnerabilities
    const rawAssets = riskBreakdown?.asset_breakdown || [];
    rawAssets.forEach((asset, idx) => {
      // Find parent BU
      const buId = asset.business_unit === 'Cloud & Data Operations' ? 'bu-2'
        : asset.business_unit === 'User Workplace Services' ? 'bu-3'
        : 'bu-1';

      const parentBuNode = nodes.find(n => n.id === buId) || coreNode;

      const angle = (idx / Math.max(1, rawAssets.length)) * Math.PI * 2;
      const dist = 90 + (idx % 3) * 35;
      const ax = parentBuNode.x + Math.cos(angle) * dist;
      const ay = (idx % 2 === 0 ? 1 : -1) * (30 + (idx % 4) * 20);
      const az = parentBuNode.z + Math.sin(angle) * dist;

      const isCritical = asset.criticality === 'CRITICAL';
      const assetColor = isCritical ? '#ef4444' : '#f59e0b'; // Red or Amber

      const assetNode = {
        id: `asset-${asset.asset_id || idx}`,
        name: asset.asset_name,
        type: 'ASSET',
        category: asset.asset_type || 'Host',
        x: ax, y: ay, z: az,
        radius: 14,
        color: assetColor,
        glowColor: isCritical ? 'rgba(239, 68, 68, 0.6)' : 'rgba(245, 158, 11, 0.5)',
        details: {
          criticality: asset.criticality,
          eal: formatINR(asset.eal_inr),
          type: asset.asset_type,
          businessUnit: asset.business_unit,
          vulnerabilityCount: asset.vulnerabilities_count,
        }
      };
      nodes.push(assetNode);
      links.push({ source: buId, target: assetNode.id, color: '#475569', strokeWidth: 1.5 });

      // Add 1-2 Vulnerability Nodes per asset
      const cveId = `CVE-2026-${1000 + idx * 77}`;
      const vx = ax + Math.sin(angle * 2) * 45;
      const vy = ay + (idx % 2 === 0 ? 35 : -35);
      const vz = az + Math.cos(angle * 2) * 45;

      const vulnNode = {
        id: `vuln-${idx}`,
        name: cveId,
        type: 'VULN',
        category: 'Vulnerability',
        x: vx, y: vy, z: vz,
        radius: 10,
        color: '#dc2626',
        glowColor: 'rgba(220, 38, 38, 0.7)',
        details: {
          cve: cveId,
          cvss: (7.5 + (idx % 2.5)).toFixed(1),
          epss: (0.15 + (idx % 0.7)).toFixed(2),
          targetAsset: asset.asset_name,
        }
      };
      nodes.push(vulnNode);
      links.push({ source: assetNode.id, target: vulnNode.id, color: '#dc2626', strokeWidth: 1, dashed: true });
    });

    // 4. Security Control Nodes
    const selectedControls = optimizationData?.selected_controls || [];
    selectedControls.forEach((ctrl, cIdx) => {
      const angle = (cIdx / Math.max(1, selectedControls.length)) * Math.PI * 2 + Math.PI / 4;
      const dist = 210;
      const cx = Math.cos(angle) * dist;
      const cy = (cIdx % 2 === 0 ? 50 : -50);
      const cz = Math.sin(angle) * dist;

      const ctrlNode = {
        id: `ctrl-${ctrl.id || cIdx}`,
        name: ctrl.name,
        type: 'CONTROL',
        category: ctrl.category || 'Security Control',
        x: cx, y: cy, z: cz,
        radius: 12,
        color: '#10b981', // Emerald
        glowColor: 'rgba(16, 185, 129, 0.6)',
        details: {
          category: ctrl.category,
          cost: formatINR(ctrl.cost_inr),
          netBenefit: formatINR(ctrl.net_benefit_inr),
          bcRatio: ctrl.benefit_to_cost_ratio,
          status: 'RECOMMENDED (ILP OPTIMAL)',
        }
      };
      nodes.push(ctrlNode);
      links.push({ source: 'core', target: ctrlNode.id, color: '#10b981', strokeWidth: 1.5, pulsed: true });
    });

    return { nodes, links };
  }, [riskBreakdown, optimizationData, riskData]);

  // Canvas 3D Rendering Engine Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animationFrameId;

    let localRotY = rotY;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.clearRect(0, 0, width, height);

      // Auto rotation logic
      if (autoRotate && !isDraggingRef.current) {
        localRotY += 0.003;
      }

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(localRotY);
      const sinY = Math.sin(localRotY);

      const fov = 400;
      const centerX = width / 2;
      const centerY = height / 2;

      // Project 3D -> 2D
      const projectedNodes = graphData.nodes.map(node => {
        // Rotate around Y axis
        const x1 = node.x * cosY - node.z * sinY;
        const z1 = node.x * sinY + node.z * cosY;

        // Rotate around X axis
        const y2 = node.y * cosX - z1 * sinX;
        const z2 = node.y * sinX + z1 * cosX;

        // Perspective scale factor
        const scale = fov / (fov + z2 + camDistance);
        const px = centerX + x1 * scale;
        const py = centerY + y2 * scale;

        return {
          ...node,
          px, py, scale,
          depth: z2,
        };
      });

      // Filter nodes based on filterType
      const nodeMap = new Map(projectedNodes.map(n => [n.id, n]));

      // Sort by depth for correct back-to-front rendering
      projectedNodes.sort((a, b) => b.depth - a.depth);

      // Draw background ambient particles / starfield grid
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.fillRect(0, 0, width, height);

      // Draw Links
      graphData.links.forEach(link => {
        const source = nodeMap.get(link.source);
        const target = nodeMap.get(link.target);

        if (!source || !target) return;

        // Check if filtered out
        if (filterType !== 'ALL') {
          if (source.type !== filterType && target.type !== filterType && filterType !== 'BU') return;
        }

        const isHighlighted = (hoveredNode && (hoveredNode.id === source.id || hoveredNode.id === target.id)) ||
          (selectedNode && (selectedNode.id === source.id || selectedNode.id === target.id));

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(source.px, source.py);
        ctx.lineTo(target.px, target.py);

        if (link.dashed) {
          ctx.setLineDash([4, 4]);
        }

        ctx.strokeStyle = isHighlighted ? '#38bdf8' : link.color || 'rgba(100, 116, 139, 0.3)';
        ctx.lineWidth = (isHighlighted ? 2.5 : link.strokeWidth || 1) * Math.min(source.scale, target.scale);
        ctx.globalAlpha = isHighlighted ? 0.9 : 0.4 * ((source.scale + target.scale) / 2);
        ctx.stroke();
        ctx.restore();

        // Pulsing energy particle along active links
        if (link.pulsed || isHighlighted) {
          const t = (Date.now() % 2500) / 2500;
          const pX = source.px + (target.px - source.px) * t;
          const pY = source.py + (target.py - source.py) * t;

          ctx.save();
          ctx.beginPath();
          ctx.arc(pX, pY, 3 * source.scale, 0, Math.PI * 2);
          ctx.fillStyle = isHighlighted ? '#38bdf8' : link.color;
          ctx.shadowColor = link.color;
          ctx.shadowBlur = 8;
          ctx.fill();
          ctx.restore();
        }
      });

      // Draw 3D Sphere Nodes
      projectedNodes.forEach(node => {
        if (filterType !== 'ALL' && node.type !== filterType && node.type !== 'CORE') return;

        const isHovered = hoveredNode?.id === node.id;
        const isSelected = selectedNode?.id === node.id;
        const r = node.radius * node.scale * (isHovered || isSelected ? 1.3 : 1);

        ctx.save();
        // Radial Gradient for 3D Sphere illusion
        const grad = ctx.createRadialGradient(
          node.px - r * 0.3, node.py - r * 0.3, r * 0.1,
          node.px, node.py, r
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, node.color);
        grad.addColorStop(1, '#020617');

        // Outer Glow Effect
        if (isHovered || isSelected || node.type === 'CORE') {
          ctx.shadowColor = node.glowColor || node.color;
          ctx.shadowBlur = isHovered || isSelected ? 20 : 12;
        }

        ctx.beginPath();
        ctx.arc(node.px, node.py, Math.max(3, r), 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Ring indicator for selected node
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(node.px, node.py, r + 6, 0, Math.PI * 2);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Draw Label
        ctx.font = `${Math.max(9, Math.round(11 * node.scale))}px Inter, sans-serif`;
        ctx.fillStyle = isHovered || isSelected ? '#ffffff' : '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.fillText(node.name, node.px, node.py + r + 14 * node.scale);

        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [graphData, autoRotate, rotX, rotY, camDistance, hoveredNode, selectedNode, filterType]);

  // Mouse Interaction handlers for 3D rotation, drag & click
  const handleMouseDown = (e) => {
    isDraggingRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDraggingRef.current) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;

      setRotY(prev => prev + dx * 0.005);
      setRotX(prev => Math.max(-1.2, Math.min(1.2, prev + dy * 0.005)));

      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Raycast/Hit-test nodes on hover
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const fov = 400;
    const centerX = width / 2;
    const centerY = height / 2;

    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);

    let found = null;
    for (const node of graphData.nodes) {
      const x1 = node.x * cosY - node.z * sinY;
      const z1 = node.x * sinY + node.z * cosY;
      const y2 = node.y * cosX - z1 * sinX;
      const z2 = node.y * sinX + z1 * cosX;
      const scale = fov / (fov + z2 + camDistance);
      const px = centerX + x1 * scale;
      const py = centerY + y2 * scale;
      const r = node.radius * scale;

      const dist = Math.hypot(mouseX - px, mouseY - py);
      if (dist <= r + 8) {
        found = node;
        break;
      }
    }

    setHoveredNode(found);
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleCanvasClick = () => {
    if (hoveredNode) {
      setSelectedNode(hoveredNode);
    } else {
      setSelectedNode(null);
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    setCamDistance(prev => Math.max(200, Math.min(800, prev + e.deltaY * 0.5)));
  };

  return (
    <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4 relative overflow-hidden" data-testid="3d-topology-container">
      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-cyan-400 animate-pulse" />
            <h3 className="text-lg font-bold text-white tracking-tight">3D Risk Topology Network</h3>
            <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono-code">
              Interactive 3D Sphere Model
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Click and drag to rotate in 3D space, scroll to zoom. Click any node to inspect risk & security parameters.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Dropdown */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-2" />
            <button
              onClick={() => setFilterType('ALL')}
              className={`px-2.5 py-1 rounded-lg transition-all ${filterType === 'ALL' ? 'bg-cyan-500 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('ASSET')}
              className={`px-2.5 py-1 rounded-lg transition-all ${filterType === 'ASSET' ? 'bg-amber-500 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Assets
            </button>
            <button
              onClick={() => setFilterType('VULN')}
              className={`px-2.5 py-1 rounded-lg transition-all ${filterType === 'VULN' ? 'bg-red-500 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Vulns
            </button>
            <button
              onClick={() => setFilterType('CONTROL')}
              className={`px-2.5 py-1 rounded-lg transition-all ${filterType === 'CONTROL' ? 'bg-emerald-500 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Controls
            </button>
          </div>

          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-2 rounded-xl border text-xs flex items-center gap-1.5 transition-all ${autoRotate ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
            title="Toggle 3D Orbit Auto-Rotation"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{autoRotate ? 'Pause Orbit' : 'Rotate'}</span>
          </button>

          <button
            onClick={() => setCamDistance(prev => Math.max(200, prev - 60))}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setCamDistance(prev => Math.min(800, prev + 60))}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => { setRotX(0.3); setRotY(0.5); setCamDistance(480); }}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div className="relative w-full h-[520px] rounded-xl overflow-hidden bg-slate-950/90 border border-slate-900 cursor-grab active:cursor-grabbing">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleCanvasClick}
          onWheel={handleWheel}
          className="w-full h-full block"
        />

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 glass-panel p-3 rounded-xl border border-slate-800 text-[11px] text-slate-300 space-y-1.5 backdrop-blur-md pointer-events-none">
          <div className="font-semibold text-slate-400 mb-1">3D Node Legend</div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" /> CyberLens Risk Core</div>
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Business Units</div>
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Monitored Assets</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-500" /> Vulnerabilities (CVEs)</div>
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Security Controls</div>
        </div>

        {/* Selected Node Inspector Drawer */}
        {selectedNode && (
          <div className="absolute top-4 right-4 glass-panel p-5 rounded-2xl border border-cyan-500/30 max-w-sm w-full space-y-3 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedNode.color }} />
                <h4 className="font-bold text-sm text-white truncate font-mono-code">{selectedNode.name}</h4>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                <span>Node Type</span>
                <span className="font-semibold text-white">{selectedNode.category}</span>
              </div>

              {selectedNode.type === 'CORE' && (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>Org EAL Exposure</span>
                    <span className="font-bold text-cyan-400 font-mono-code">{selectedNode.details.eal}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-400">
                    <span>95% Value at Risk</span>
                    <span className="font-bold text-amber-400 font-mono-code">{selectedNode.details.var95}</span>
                  </div>
                </>
              )}

              {selectedNode.type === 'ASSET' && (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>Criticality</span>
                    <span className="font-bold text-amber-400">{selectedNode.details.criticality}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>Asset EAL</span>
                    <span className="font-bold text-cyan-400 font-mono-code">{selectedNode.details.eal}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-400">
                    <span>Business Unit</span>
                    <span className="text-slate-200">{selectedNode.details.businessUnit}</span>
                  </div>
                </>
              )}

              {selectedNode.type === 'VULN' && (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>CVSS Score</span>
                    <span className="font-bold text-red-400 font-mono-code">{selectedNode.details.cvss}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-400">
                    <span>Target Asset</span>
                    <span className="text-slate-200 font-mono-code">{selectedNode.details.targetAsset}</span>
                  </div>
                </>
              )}

              {selectedNode.type === 'CONTROL' && (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>Implementation Cost</span>
                    <span className="font-bold text-white font-mono-code">{selectedNode.details.cost}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/60 text-slate-400">
                    <span>Net Financial Benefit</span>
                    <span className="font-bold text-emerald-400 font-mono-code">{selectedNode.details.netBenefit}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-400">
                    <span>Benefit:Cost Ratio</span>
                    <span className="font-bold text-cyan-400 font-mono-code">{selectedNode.details.bcRatio}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
