import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchNeighbors } from '../utils/api';
import { getSectorColor } from '../utils/colors';

export default function NodePanel({ node, onClose, onHighlight, onSelectNode }) {
  const [neighbors, setNeighbors] = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [depth,     setDepth]     = useState(1);

  useEffect(() => {
    if (!node) return;
    setLoading(true);
    fetchNeighbors(node.ticker, depth).then(data => {
      setNeighbors(data.neighbors || []);
      const tickers = new Set([node.ticker, ...(data.neighbors || []).map(n => n.ticker)]);
      onHighlight(tickers);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [node?.ticker, depth]);

  if (!node) return null;

  const sectorColor = getSectorColor(node.sector);

  return (
    <Panel>
      <PanelHeader color={sectorColor}>
        <HeaderTop>
          <TickerBig style={{ color: sectorColor }}>{node.ticker}</TickerBig>
          <CloseBtn onClick={onClose}>✕</CloseBtn>
        </HeaderTop>
        <CompanyName>{node.name || node.ticker}</CompanyName>
        <SectorBadge style={{ background: sectorColor + '22', color: sectorColor, borderColor: sectorColor + '44' }}>
          {node.sector || 'Unknown'}
        </SectorBadge>
      </PanelHeader>

      <PanelBody>
        {/* Stats row */}
        <StatsRow>
          <StatBox>
            <StatVal style={{ color: sectorColor }}>{node.degree || neighbors.length}</StatVal>
            <StatLabel>Connections</StatLabel>
          </StatBox>
          <StatBox>
            <StatVal>{node.country || 'US'}</StatVal>
            <StatLabel>Country</StatLabel>
          </StatBox>
          <StatBox>
            <StatVal>{node.series_type || 'Company'}</StatVal>
            <StatLabel>Type</StatLabel>
          </StatBox>
        </StatsRow>

        {/* Depth toggle */}
        <DepthRow>
          <DepthLabel>Show connections:</DepthLabel>
          <DepthToggle>
            <DepthBtn active={depth === 1} onClick={() => setDepth(1)}>1st degree</DepthBtn>
            <DepthBtn active={depth === 2} onClick={() => setDepth(2)}>2nd degree</DepthBtn>
          </DepthToggle>
        </DepthRow>

        {/* Neighbors */}
        <NeighborSection>
          <NeighborHeader>
            <span>Related Companies</span>
            {loading
              ? <LoadingDot />
              : <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{neighbors.length} found</span>
            }
          </NeighborHeader>

          <NeighborList>
            {neighbors
              .sort((a, b) => b.weight - a.weight)
              .map(n => (
                <NeighborItem
                  key={n.ticker}
                  onClick={() => onSelectNode({ ticker: n.ticker, name: n.name, sector: n.sector, degree: n.degree })}
                >
                  <NeighborLeft>
                    <NeighborTicker style={{ color: getSectorColor(n.sector) }}>
                      {n.ticker}
                    </NeighborTicker>
                    <NeighborName>{n.name || n.ticker}</NeighborName>
                  </NeighborLeft>
                  <NeighborRight>
                    <WeightBar>
                      <WeightFill
                        style={{
                          width: `${Math.round(n.weight * 100)}%`,
                          background: getSectorColor(n.sector),
                        }}
                      />
                    </WeightBar>
                    <WeightVal>{n.weight?.toFixed(2)}</WeightVal>
                  </NeighborRight>
                </NeighborItem>
              ))}
          </NeighborList>
        </NeighborSection>

        {/* Explore button */}
        <ExploreBtn
          style={{ borderColor: sectorColor + '55', color: sectorColor }}
          onClick={() => {
            const tickers = new Set([node.ticker, ...neighbors.map(n => n.ticker)]);
            onHighlight(tickers);
          }}
        >
          ⬡ Highlight Network
        </ExploreBtn>
      </PanelBody>
    </Panel>
  );
}

const Panel = styled.div`
  position: absolute;
  top: 16px;
  right: 70px;
  width: 300px;
  max-height: calc(100vh - 100px);
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  z-index: 30;
  box-shadow: 0 8px 40px rgba(0,0,0,0.6);
  backdrop-filter: blur(12px);
`;

const PanelHeader = styled.div`
  padding: 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
`;

const HeaderTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
`;

const TickerBig = styled.span`
  font-family: 'JetBrains Mono', monospace;
  font-size: 22px;
  font-weight: 700;
`;

const CloseBtn = styled.button`
  background: none;
  color: var(--text-muted);
  font-size: 14px;
  padding: 4px 8px;
  border-radius: 6px;
  &:hover { background: var(--bg-hover); color: var(--text-primary); }
`;

const CompanyName = styled.div`
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  line-height: 1.3;
`;

const SectorBadge = styled.span`
  font-size: 11px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 20px;
  border: 1px solid;
  display: inline-block;
`;

const PanelBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const StatsRow = styled.div`
  display: flex;
  gap: 8px;
`;

const StatBox = styled.div`
  flex: 1;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 8px;
  text-align: center;
`;

const StatVal = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 2px;
`;

const StatLabel = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const DepthRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const DepthLabel = styled.span`
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
`;

const DepthToggle = styled.div`
  display: flex;
  gap: 4px;
`;

const DepthBtn = styled.button`
  padding: 4px 10px;
  background: ${p => p.active ? 'var(--accent)' : 'var(--bg-card)'};
  border: 1px solid ${p => p.active ? 'var(--accent)' : 'var(--border)'};
  color: ${p => p.active ? '#fff' : 'var(--text-muted)'};
  border-radius: 6px;
  font-size: 11px;
  transition: all 0.15s;
  &:hover { border-color: var(--accent); color: var(--text-primary); }
`;

const NeighborSection = styled.div``;

const NeighborHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--text-muted);
  margin-bottom: 8px;
`;

const LoadingDot = styled.div`
  width: 10px; height: 10px;
  border: 2px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  @keyframes spin { to { transform: rotate(360deg); } }
`;

const NeighborList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-height: 280px;
  overflow-y: auto;
`;

const NeighborItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.15s;
  &:hover {
    background: var(--bg-hover);
    border-color: var(--border);
  }
`;

const NeighborLeft = styled.div`min-width: 0; flex: 1;`;

const NeighborTicker = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 600;
`;

const NeighborName = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const NeighborRight = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
  margin-left: 8px;
`;

const WeightBar = styled.div`
  width: 60px; height: 4px;
  background: var(--border);
  border-radius: 2px;
  overflow: hidden;
`;

const WeightFill = styled.div`
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s;
`;

const WeightVal = styled.span`
  font-size: 9px;
  color: var(--text-muted);
  font-family: 'JetBrains Mono', monospace;
`;

const ExploreBtn = styled.button`
  width: 100%;
  padding: 10px;
  background: transparent;
  border: 1px solid;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
  &:hover { opacity: 0.8; }
`;
