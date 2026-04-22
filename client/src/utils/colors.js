export const SECTOR_COLORS = {
  'Technology':             '#3b82f6',
  'Healthcare':             '#06b6d4',
  'Financial Services':     '#f59e0b',
  'Energy':                 '#10b981',
  'Consumer Cyclical':      '#8b5cf6',
  'Consumer Defensive':     '#a78bfa',
  'Industrials':            '#f97316',
  'Basic Materials':        '#6b7280',
  'Real Estate':            '#14b8a6',
  'Utilities':              '#84cc16',
  'Communication Services': '#22d3ee',
  'Unknown':                '#4b5563',
  '':                       '#4b5563',
};

export function getSectorColor(sector) {
  return SECTOR_COLORS[sector] || SECTOR_COLORS['Unknown'];
}

export function getSectorColorDim(sector) {
  const hex = getSectorColor(sector);
  return hex + '66'; // 40% opacity
}

// Cytoscape stylesheet
export function buildCytoscapeStylesheet(highlightSet, selectedTicker) {
  return [
    {
      selector: 'node',
      style: {
        'width': 'mapData(degree, 1, 100, 8, 40)',
        'height': 'mapData(degree, 1, 100, 8, 40)',
        'background-color': 'data(color)',
        'border-width': 1.5,
        'border-color': 'data(borderColor)',
        'label': 'data(label)',
        'font-size': '8px',
        'color': '#94a3b8',
        'text-valign': 'bottom',
        'text-margin-y': 3,
        'text-outline-width': 2,
        'text-outline-color': '#0a0e1a',
        'transition-property': 'background-color, border-color, border-width, width, height',
        'transition-duration': '0.2s',
        'z-index': 1,
      },
    },
    {
      selector: 'node[?highlighted]',
      style: {
        'border-width': 3,
        'border-color': '#ffffff',
        'z-index': 10,
        'font-size': '10px',
        'color': '#ffffff',
      },
    },
    {
      selector: 'node[?selected]',
      style: {
        'border-width': 4,
        'border-color': '#ffffff',
        'background-color': '#ffffff',
        'z-index': 20,
        'width': 28,
        'height': 28,
        'font-size': '11px',
        'color': '#ffffff',
        'font-weight': 600,
      },
    },
    {
      selector: 'node.dimmed',
      style: {
        'opacity': 0.2,
      },
    },
    {
      selector: 'edge',
      style: {
        'width': 'mapData(weight, 0, 1, 0.3, 2)',
        'line-color': '#2a3a55',
        'opacity': 0.6,
        'curve-style': 'haystack',
        'haystack-radius': 0,
        'transition-property': 'line-color, opacity, width',
        'transition-duration': '0.2s',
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
      style: {
        'opacity': 0.05,
      },
    },
  ];
}
