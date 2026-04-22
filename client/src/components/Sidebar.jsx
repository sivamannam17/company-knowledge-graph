import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { getSectorColor } from '../utils/colors';
import { fetchTopNodes } from '../utils/api';

export default function Sidebar({
  open, onToggle, sectors, activeSector, onSectorChange,
  selectedNode, onHighlight, onSelectNode,
}) {
  const [topNodes, setTopNodes] = useState([]);

  useEffect(() => {
    fetchTopNodes(15).then(setTopNodes).catch(() => {});
  }, []);

  return (
    <Drawer open={open}>
      <ToggleBtn onClick={onToggle} open={open}>
        {open ? '◀' : '▶'}
      </ToggleBtn>

      {open && (
        <Content>
          {/* ── Sector filter ─────────────────────────────── */}
          <Section>
            <SectionTitle>Sectors</SectionTitle>
            <SectorList>
              <SectorItem
                active={activeSector === 'all'}
                onClick={() => onSectorChange('all')}
              >
                <SectorDot style={{ background: '#4b5563' }} />
                <SectorName>All Sectors</SectorName>
                <SectorCount>{sectors.reduce((s, x) => s + Number(x.count), 0).toLocaleString()}</SectorCount>
              </SectorItem>
              {sectors.map(s => (
                <SectorItem
                  key={s.sector}
                  active={activeSector === s.sector}
                  color={getSectorColor(s.sector)}
                  onClick={() => onSectorChange(s.sector)}
                >
                  <SectorDot style={{ background: getSectorColor(s.sector) }} />
                  <SectorName>{s.sector || 'Other'}</SectorName>
                  <SectorCount>{Number(s.count).toLocaleString()}</SectorCount>
                </SectorItem>
              ))}
            </SectorList>
          </Section>

          {/* ── Top connected nodes ───────────────────────── */}
          <Section>
            <SectionTitle>Most Connected</SectionTitle>
            <NodeList>
              {topNodes.map((n, i) => (
                <NodeItem
                  key={n.ticker}
                  onClick={() => {
                    onSelectNode(n);
                    onHighlight(new Set([n.ticker]));
                  }}
                >
                  <Rank>{i + 1}</Rank>
                  <NodeInfo>
                    <NodeTicker style={{ color: getSectorColor(n.sector) }}>
                      {n.ticker}
                    </NodeTicker>
                    <NodeName>{n.name || n.ticker}</NodeName>
                  </NodeInfo>
                  <DegreeBar>
                    <DegreeBarFill
                      style={{
                        width: `${Math.min((n.degree / (topNodes[0]?.degree || 1)) * 100, 100)}%`,
                        background: getSectorColor(n.sector),
                      }}
                    />
                    <DegreeText>{n.degree}</DegreeText>
                  </DegreeBar>
                </NodeItem>
              ))}
            </NodeList>
          </Section>

          {/* ── Help tip ──────────────────────────────────── */}
          <HelpTip>
            <TipIcon>💡</TipIcon>
            <TipText>
              Click any node to explore its connections.<br />
              Scroll to zoom · Drag to pan
            </TipText>
          </HelpTip>
        </Content>
      )}
    </Drawer>
  );
}

const Drawer = styled.aside`
  position: relative;
  width: ${p => p.open ? '260px' : '0px'};
  min-width: ${p => p.open ? '260px' : '0px'};
  background: var(--bg-secondary);
  border-right: 1px solid var(--border);
  transition: width 0.25s ease, min-width 0.25s ease;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  z-index: 40;
`;

const ToggleBtn = styled.button`
  position: absolute;
  top: 50%;
  right: ${p => p.open ? '-14px' : '-14px'};
  transform: translateY(-50%);
  width: 24px;
  height: 48px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  border-radius: 0 8px 8px 0;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  transition: background 0.15s, color 0.15s;
  &:hover { background: var(--bg-hover); color: var(--accent); }
`;

const Content = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Section = styled.div``;

const SectionTitle = styled.div`
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border);
`;

const SectorList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const SectorItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  background: ${p => p.active ? 'var(--bg-hover)' : 'transparent'};
  border: 1px solid ${p => p.active ? (p.color || 'var(--accent)') : 'transparent'};
  transition: all 0.15s;
  &:hover { background: var(--bg-hover); }
`;

const SectorDot = styled.span`
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
`;

const SectorName = styled.span`
  flex: 1;
  font-size: 12px;
  color: var(--text-secondary);
`;

const SectorCount = styled.span`
  font-size: 11px;
  color: var(--text-muted);
  font-family: 'JetBrains Mono', monospace;
`;

const NodeList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const NodeItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
  &:hover { background: var(--bg-hover); }
`;

const Rank = styled.span`
  font-size: 10px;
  color: var(--text-muted);
  width: 16px;
  text-align: right;
  flex-shrink: 0;
`;

const NodeInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const NodeTicker = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 600;
`;

const NodeName = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const DegreeBar = styled.div`
  width: 50px;
  flex-shrink: 0;
  position: relative;
`;

const DegreeBarFill = styled.div`
  height: 3px;
  border-radius: 2px;
  margin-bottom: 2px;
`;

const DegreeText = styled.div`
  font-size: 9px;
  color: var(--text-muted);
  font-family: 'JetBrains Mono', monospace;
  text-align: right;
`;

const HelpTip = styled.div`
  display: flex;
  gap: 8px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
  margin-top: auto;
`;

const TipIcon = styled.span`font-size: 14px;`;

const TipText = styled.p`
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.6;
`;
