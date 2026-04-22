import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import cytoscape from 'cytoscape';
import fcose from 'cytoscape-fcose';
import styled from 'styled-components';
import { getSectorColor } from '../utils/colors';

cytoscape.use(fcose);

const LAYOUT = {
  name: 'preset',  // use pre-computed positions from graph data
  fit: true,
  padding: 60,
};

export default function GraphView({
  graphData,
  selectedNode,
  highlightNodes,
  onNodeSelect,
  searchQuery,
}) {
  const containerRef = useRef(null);
  const cyRef        = useRef(null);

  // Build cytoscape elements from graph data
  const elements = useMemo(() => {
    if (!graphData?.nodes?.length) return [];

    const nodes = graphData.nodes.map(n => ({
      data: {
        id:          n.ticker,
        label:       n.ticker,
        ticker:      n.ticker,
        name:        n.name || n.ticker,
        sector:      n.sector || 'Unknown',
        degree:      n.degree || 1,
        color:       getSectorColor(n.sector),
        borderColor: getSectorColor(n.sector),
      },
      position: {
        x: (n.pos_x || 0) * 2000,
        y: (n.pos_y || 0) * 2000,
      },
    }));

    const nodeIds = new Set(graphData.nodes.map(n => n.ticker));
    const edges = graphData.edges
     .filter(e => nodeIds.has(e.source) && nodeIds.has(e.target))
     .map((e) => ({
       data: {
         id:     `e-${e.source}-${e.target}`,
         source: e.source,
         target: e.target,
         weight: e.weight || 1,
       },
     }));

    return [...nodes, ...edges];
  }, [graphData]);

  // Initialize Cytoscape once
  useEffect(() => {
    if (!containerRef.current || !elements.length) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: getCyStyle(),
      layout: LAYOUT,
      minZoom: 0.05,
      maxZoom: 8,
      wheelSensitivity: 0.3,
    });

    cyRef.current = cy;

    // Node click
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      onNodeSelect({
        ticker:  node.data('ticker'),
        name:    node.data('name'),
        sector:  node.data('sector'),
        degree:  node.data('degree'),
      });
    });

    // Background click = deselect
    cy.on('tap', (evt) => {
      if (evt.target === cy) onNodeSelect(null);
    });

    // Tooltip on hover
    cy.on('mouseover', 'node', (evt) => {
      const node = evt.target;
      node.style('cursor', 'pointer');
    });

    return () => { cy.destroy(); cyRef.current = null; };
  }, [elements]);

  // Highlight nodes when highlightNodes set changes
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.nodes().removeClass('highlighted dimmed');
      cy.edges().removeClass('highlighted dimmed');

      if (highlightNodes.size > 0) {
        cy.nodes().addClass('dimmed');
        cy.edges().addClass('dimmed');

        highlightNodes.forEach(ticker => {
          const node = cy.$(`#${CSS.escape(ticker)}`);
          if (node.length) {
            node.removeClass('dimmed').addClass('highlighted');
            node.connectedEdges().removeClass('dimmed').addClass('highlighted');
            node.neighborhood('node').removeClass('dimmed').addClass('highlighted');
          }
        });
      }
    });
  }, [highlightNodes]);

  // Selected node highlight
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.nodes().removeClass('selected dimmed');
      cy.edges().removeClass('highlighted dimmed');

      if (selectedNode) {
        const node = cy.$(`#${CSS.escape(selectedNode.ticker)}`);
        if (node.length) {
          cy.nodes().addClass('dimmed');
          cy.edges().addClass('dimmed');

          node.removeClass('dimmed').addClass('selected');
          const neighbors = node.neighborhood('node');
          neighbors.removeClass('dimmed').addClass('highlighted');
          node.connectedEdges().removeClass('dimmed').addClass('highlighted');

          // Smooth pan to selected node
          cy.animate({
            center: { eles: node },
            zoom: Math.max(cy.zoom(), 1.2),
          }, { duration: 400, easing: 'ease-in-out-cubic' });
        }
      }
    });
  }, [selectedNode]);

  // Search highlighting
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    if (!searchQuery) {
      cy.nodes().removeClass('highlighted dimmed');
      cy.edges().removeClass('dimmed highlighted');
      return;
    }
    const q = searchQuery.toLowerCase();
    cy.batch(() => {
      cy.nodes().addClass('dimmed');
      cy.edges().addClass('dimmed');
      cy.nodes().filter(n =>
        n.data('ticker').toLowerCase().includes(q) ||
        n.data('name').toLowerCase().includes(q)
      ).removeClass('dimmed').addClass('highlighted');
    });
  }, [searchQuery]);

  return (
    <Container ref={containerRef}>
      <ZoomControls cy={cyRef} />
      <Legend />
    </Container>
  );
}

// ── Zoom controls ──────────────────────────────────────────────────────────
function ZoomControls({ cy }) {
  const zoom = (factor) => {
    const c = cy.current;
    if (!c) return;
    c.animate({ zoom: c.zoom() * factor, center: { x: c.width() / 2, y: c.height() / 2 } }, { duration: 200 });
  };
  const fit = () => cy.current?.fit(undefined, 60);

  return (
    <ZoomBar>
      <ZBtn onClick={() => zoom(1.3)}>+</ZBtn>
      <ZBtn onClick={() => zoom(0.77)}>−</ZBtn>
      <ZBtn onClick={fit} title="Fit all">⊡</ZBtn>
    </ZoomBar>
  );
}

// ── Sector legend ──────────────────────────────────────────────────────────
const SECTOR_COLORS = {
  'Technology': '#3b82f6', 'Healthcare': '#06b6d4',
  'Financial Services': '#f59e0b', 'Energy': '#10b981',
  'Consumer Cyclical': '#8b5cf6', 'Consumer Defensive': '#a78bfa',
  'Industrials': '#f97316', 'Basic Materials': '#6b7280',
  'Real Estate': '#14b8a6', 'Utilities': '#84cc16',
  'Communication Services': '#22d3ee',
};

function Legend() {
  return (
    <LegendBox>
      {Object.entries(SECTOR_COLORS).map(([sector, color]) => (
        <LegendItem key={sector}>
          <LegendDot style={{ background: color }} />
          <span>{sector}</span>
        </LegendItem>
      ))}
    </LegendBox>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
function getCyStyle() {
  return [
    {
      selector: 'node',
      style: {
        'width': 'mapData(degree, 1, 200, 7, 36)',
        'height': 'mapData(degree, 1, 200, 7, 36)',
        'background-color': 'data(color)',
        'border-width': 1,
        'border-color': 'data(color)',
        'border-opacity': 0.8,
        'label': 'data(label)',
        'font-size': '7px',
        'color': '#94a3b8',
        'text-valign': 'bottom',
        'text-margin-y': 3,
        'text-outline-width': 2,
        'text-outline-color': '#0a0e1a',
        'transition-property': 'opacity, border-width, border-color, width, height',
        'transition-duration': '150ms',
      },
    },
    {
      selector: 'node.highlighted',
      style: {
        'border-width': 2.5,
        'border-color': '#ffffff',
        'font-size': '9px',
        'color': '#e2e8f0',
        'z-index': 10,
      },
    },
    {
      selector: 'node.selected',
      style: {
        'border-width': 3.5,
        'border-color': '#ffffff',
        'background-color': '#ffffff',
        'width': 26, 'height': 26,
        'font-size': '10px',
        'color': '#ffffff',
        'z-index': 20,
      },
    },
    {
      selector: 'node.dimmed',
      style: { 'opacity': 0.12 },
    },
    {
      selector: 'edge',
      style: {
        'width': 'mapData(weight, 0, 1, 0.3, 1.5)',
        'line-color': '#1e3a5f',
        'opacity': 0.5,
        'curve-style': 'haystack',
      },
    },
    {
      selector: 'edge.highlighted',
      style: {
        'line-color': '#3b82f6',
        'opacity': 1,
        'width': 2,
        'z-index': 5,
      },
    },
    {
      selector: 'edge.dimmed',
      style: { 'opacity': 0.04 },
    },
  ];
}

const Container = styled.div`
  width: 100%;
  height: 100%;
  background: radial-gradient(ellipse at center, #0d1424 0%, #0a0e1a 100%);
  cursor: grab;
  &:active { cursor: grabbing; }
`;

const ZoomBar = styled.div`
  position: absolute;
  bottom: 24px;
  right: 24px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  z-index: 10;
`;

const ZBtn = styled.button`
  width: 34px;
  height: 34px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-primary);
  border-radius: 8px;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, border-color 0.15s;
  &:hover {
    background: var(--bg-hover);
    border-color: var(--accent);
    color: var(--accent);
  }
`;

const LegendBox = styled.div`
  position: absolute;
  bottom: 24px;
  left: 16px;
  background: rgba(17,24,39,0.92);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 260px;
  overflow-y: auto;
  z-index: 10;
  backdrop-filter: blur(8px);
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: var(--text-secondary);
`;

const LegendDot = styled.span`
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
`;
