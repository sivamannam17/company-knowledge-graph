import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import GraphView from './components/GraphView';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import NodePanel from './components/NodePanel';
import StatsPanel from './components/StatsPanel';
import { fetchGraph, fetchStats, fetchSectors } from './utils/api';
import './App.css';

export default function App() {
  const [graphData,      setGraphData]      = useState({ nodes: [], edges: [] });
  const [stats,          setStats]          = useState(null);
  const [sectors,        setSectors]        = useState([]);
  const [selectedNode,   setSelectedNode]   = useState(null);
  const [activeSector,   setActiveSector]   = useState('all');
  const [searchQuery,    setSearchQuery]    = useState('');
  const [highlightNodes, setHighlightNodes] = useState(new Set());
  const [loading,        setLoading]        = useState(true);
  const [showStats,      setShowStats]      = useState(false);
  const [sidebarOpen,    setSidebarOpen]    = useState(true);

  // Load initial data
  useEffect(() => {
    Promise.all([
      fetchGraph({ sector: 'all', limit: 1500 }),
      fetchStats(),
      fetchSectors(),
    ]).then(([graph, statsData, sectorsData]) => {
      setGraphData(graph);
      setStats(statsData);
      setSectors(sectorsData);
      setLoading(false);
    }).catch(err => {
      console.error('Failed to load graph:', err);
      setLoading(false);
    });
  }, []);

  // Re-fetch when sector changes
  useEffect(() => {
    if (loading) return;
    setLoading(true);
    fetchGraph({ sector: activeSector, limit: 1500 }).then(graph => {
      setGraphData(graph);
      setLoading(false);
    });
  }, [activeSector]);

  const handleNodeSelect = useCallback((node) => {
    setSelectedNode(node);
    setSidebarOpen(true);
  }, []);

  const handleHighlight = useCallback((tickers) => {
    setHighlightNodes(new Set(tickers));
  }, []);

  const handleSearch = useCallback((q) => {
    setSearchQuery(q);
  }, []);

  return (
    <AppShell>
      <TopBar
        searchQuery={searchQuery}
        onSearch={handleSearch}
        onHighlight={handleHighlight}
        onSelectNode={handleNodeSelect}
        onToggleStats={() => setShowStats(s => !s)}
        showStats={showStats}
        totalNodes={stats?.totalNodes}
        totalEdges={stats?.totalEdges}
      />

      <MainArea>
        <Sidebar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen(s => !s)}
          sectors={sectors}
          activeSector={activeSector}
          onSectorChange={setActiveSector}
          selectedNode={selectedNode}
          onHighlight={handleHighlight}
          onSelectNode={handleNodeSelect}
        />

        <GraphContainer>
          {loading && (
            <LoadingOverlay>
              <Spinner />
              <LoadingText>Loading Knowledge Graph…</LoadingText>
              <LoadingText style={{ fontSize: 12, opacity: 0.6 }}>
                {graphData.nodes.length > 0
                  ? `${graphData.nodes.length} nodes loaded`
                  : 'Fetching data…'}
              </LoadingText>
            </LoadingOverlay>
          )}

          <GraphView
            graphData={graphData}
            selectedNode={selectedNode}
            highlightNodes={highlightNodes}
            onNodeSelect={handleNodeSelect}
            searchQuery={searchQuery}
          />

          {selectedNode && (
            <NodePanel
              node={selectedNode}
              onClose={() => setSelectedNode(null)}
              onHighlight={handleHighlight}
              onSelectNode={handleNodeSelect}
            />
          )}

          {showStats && stats && (
            <StatsPanel
              stats={stats}
              onClose={() => setShowStats(false)}
            />
          )}
        </GraphContainer>
      </MainArea>
    </AppShell>
  );
}

const AppShell = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: var(--bg-primary);
`;

const MainArea = styled.div`
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const GraphContainer = styled.div`
  position: relative;
  flex: 1;
  overflow: hidden;
`;

const LoadingOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(10,14,26,0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  z-index: 100;
`;

const Spinner = styled.div`
  width: 40px;
  height: 40px;
  border: 3px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  @keyframes spin { to { transform: rotate(360deg); } }
`;

const LoadingText = styled.p`
  color: var(--text-secondary);
  font-size: 14px;
`;
