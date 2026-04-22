import React from 'react';
import styled from 'styled-components';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { getSectorColor } from '../utils/colors';

export default function StatsPanel({ stats, onClose }) {
  if (!stats) return null;

  const sectorData = (stats.sectorDistribution || []).map(s => ({
    name:  s.sector || 'Unknown',
    value: Number(s.count),
    color: getSectorColor(s.sector),
  }));

  return (
    <Panel>
      <Header>
        <Title>📊 Graph Statistics</Title>
        <CloseBtn onClick={onClose}>✕</CloseBtn>
      </Header>

      <Body>
        {/* Summary cards */}
        <CardRow>
          <Card>
            <CardVal>{stats.totalNodes?.toLocaleString()}</CardVal>
            <CardLabel>Total Companies</CardLabel>
          </Card>
          <Card>
            <CardVal>{stats.totalEdges?.toLocaleString()}</CardVal>
            <CardLabel>Total Connections</CardLabel>
          </Card>
          <Card>
            <CardVal>{(stats.totalEdges / stats.totalNodes).toFixed(1)}</CardVal>
            <CardLabel>Avg Connections</CardLabel>
          </Card>
        </CardRow>

        {/* Sector pie chart */}
        <ChartSection>
          <ChartTitle>Companies by Sector</ChartTitle>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={sectorData}
                cx="50%" cy="50%"
                innerRadius={45} outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {sectorData.map((entry, index) => (
                  <Cell key={entry.name} fill={entry.color} opacity={0.85} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                  fontSize: 12,
                }}
                formatter={(value, name) => [value.toLocaleString(), name]}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartSection>

        {/* Sector bar */}
        <ChartSection>
          <ChartTitle>Sector Distribution</ChartTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sectorData} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category" dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                width={120}
              />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {sectorData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartSection>

        {/* Top nodes */}
        <ChartSection>
          <ChartTitle>Top Connected Companies</ChartTitle>
          <TopList>
            {(stats.topNodes || []).map((n, i) => (
              <TopItem key={n.ticker}>
                <TopRank>#{i + 1}</TopRank>
                <TopInfo>
                  <TopTicker style={{ color: getSectorColor(n.sector) }}>{n.ticker}</TopTicker>
                  <TopName>{n.name}</TopName>
                </TopInfo>
                <TopDegree>{n.degree} links</TopDegree>
              </TopItem>
            ))}
          </TopList>
        </ChartSection>
      </Body>
    </Panel>
  );
}

const Panel = styled.div`
  position: absolute;
  top: 16px;
  left: 280px;
  width: 420px;
  max-height: calc(100vh - 100px);
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  z-index: 30;
  box-shadow: 0 8px 40px rgba(0,0,0,0.6);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
`;

const Title = styled.h3`
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
`;

const CloseBtn = styled.button`
  background: none;
  color: var(--text-muted);
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 6px;
  &:hover { background: var(--bg-hover); color: var(--text-primary); }
`;

const Body = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const CardRow = styled.div`
  display: flex;
  gap: 8px;
`;

const Card = styled.div`
  flex: 1;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 8px;
  text-align: center;
`;

const CardVal = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 18px;
  font-weight: 700;
  color: var(--accent);
`;

const CardLabel = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  margin-top: 2px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const ChartSection = styled.div`
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px;
`;

const ChartTitle = styled.div`
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--text-muted);
  margin-bottom: 10px;
`;

const TopList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const TopItem = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 8px;
  &:hover { background: var(--bg-hover); }
`;

const TopRank = styled.span`
  font-size: 10px;
  color: var(--text-muted);
  width: 24px;
  text-align: right;
  font-family: 'JetBrains Mono', monospace;
`;

const TopInfo = styled.div`flex: 1; min-width: 0;`;

const TopTicker = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 600;
`;

const TopName = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const TopDegree = styled.span`
  font-size: 10px;
  color: var(--text-muted);
  font-family: 'JetBrains Mono', monospace;
  flex-shrink: 0;
`;
