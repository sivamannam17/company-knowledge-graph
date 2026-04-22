import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { fetchSearch } from '../utils/api';
import { getSectorColor } from '../utils/colors';

export default function TopBar({
  searchQuery, onSearch, onHighlight, onSelectNode,
  onToggleStats, showStats, totalNodes, totalEdges,
}) {
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState([]);
  const [open,    setOpen]    = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);
  const inputRef    = useRef(null);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      onSearch('');
      onHighlight(new Set());
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const res = await fetchSearch(query, 15);
      setResults(res);
      setOpen(true);
      setLoading(false);
      onSearch(query);
      onHighlight(new Set(res.map(r => r.ticker)));
    }, 280);
  }, [query]);

  const handleSelect = (node) => {
    setQuery(node.name || node.ticker);
    setOpen(false);
    onSelectNode(node);
    onHighlight(new Set([node.ticker]));
    onSearch('');
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
    onSearch('');
    onHighlight(new Set());
    inputRef.current?.focus();
  };

  return (
    <Bar>
      {/* Brand */}
      <Brand>
        <BrandIcon>⬡</BrandIcon>
        <BrandText>
          <BrandName>KnowledgeGraph</BrandName>
          <BrandSub>Company Network Explorer</BrandSub>
        </BrandText>
      </Brand>

      {/* Search */}
      <SearchWrapper>
        <SearchIcon>⌕</SearchIcon>
        <SearchInput
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search ticker or company name…"
          onFocus={() => results.length && setOpen(true)}
        />
        {loading && <SearchSpinner />}
        {query && !loading && (
          <ClearBtn onClick={clearSearch}>✕</ClearBtn>
        )}
        {open && results.length > 0 && (
          <Dropdown>
            {results.map(r => (
              <DropItem key={r.ticker} onClick={() => handleSelect(r)}>
                <TickerBadge style={{ background: getSectorColor(r.sector) + '33', color: getSectorColor(r.sector) }}>
                  {r.ticker}
                </TickerBadge>
                <ItemName>{r.name || r.ticker}</ItemName>
                <ItemSector>{r.sector}</ItemSector>
                <ItemDegree>{r.degree} links</ItemDegree>
              </DropItem>
            ))}
          </Dropdown>
        )}
      </SearchWrapper>

      {/* Stats */}
      <MetaBar>
        <MetaStat>
          <MetaVal>{totalNodes?.toLocaleString() || '—'}</MetaVal>
          <MetaLabel>Companies</MetaLabel>
        </MetaStat>
        <MetaDivider />
        <MetaStat>
          <MetaVal>{totalEdges?.toLocaleString() || '—'}</MetaVal>
          <MetaLabel>Connections</MetaLabel>
        </MetaStat>
        <StatsBtn onClick={onToggleStats} active={showStats}>
          {showStats ? '✕ Stats' : '📊 Stats'}
        </StatsBtn>
      </MetaBar>
    </Bar>
  );
}

const Bar = styled.header`
  height: 56px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 20px;
  flex-shrink: 0;
  z-index: 50;
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
`;

const BrandIcon = styled.span`
  font-size: 22px;
  color: var(--accent);
  line-height: 1;
`;

const BrandText = styled.div``;

const BrandName = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.3px;
`;

const BrandSub = styled.div`
  font-size: 10px;
  color: var(--text-muted);
  letter-spacing: 0.5px;
`;

const SearchWrapper = styled.div`
  flex: 1;
  max-width: 480px;
  position: relative;
  display: flex;
  align-items: center;
`;

const SearchIcon = styled.span`
  position: absolute;
  left: 12px;
  font-size: 18px;
  color: var(--text-muted);
  pointer-events: none;
  line-height: 1;
`;

const SearchInput = styled.input`
  width: 100%;
  height: 36px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0 36px 0 36px;
  color: var(--text-primary);
  font-size: 13px;
  transition: border-color 0.2s, box-shadow 0.2s;
  &:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-glow);
  }
  &::placeholder { color: var(--text-muted); }
`;

const SearchSpinner = styled.div`
  position: absolute;
  right: 10px;
  width: 16px; height: 16px;
  border: 2px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  @keyframes spin { to { transform: rotate(360deg); } }
`;

const ClearBtn = styled.button`
  position: absolute;
  right: 10px;
  background: none;
  color: var(--text-muted);
  font-size: 12px;
  padding: 4px;
  &:hover { color: var(--text-primary); }
`;

const Dropdown = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0; right: 0;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  z-index: 200;
  box-shadow: 0 8px 32px rgba(0,0,0,0.5);
  max-height: 340px;
  overflow-y: auto;
`;

const DropItem = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid var(--border);
  &:last-child { border-bottom: none; }
  &:hover { background: var(--bg-hover); }
`;

const TickerBadge = styled.span`
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 5px;
  flex-shrink: 0;
`;

const ItemName = styled.span`
  flex: 1;
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ItemSector = styled.span`
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
`;

const ItemDegree = styled.span`
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
`;

const MetaBar = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
  margin-left: auto;
`;

const MetaStat = styled.div`
  text-align: center;
`;

const MetaVal = styled.div`
  font-size: 15px;
  font-weight: 700;
  color: var(--accent);
  font-family: 'JetBrains Mono', monospace;
`;

const MetaLabel = styled.div`
  font-size: 9px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.8px;
`;

const MetaDivider = styled.div`
  width: 1px;
  height: 28px;
  background: var(--border);
`;

const StatsBtn = styled.button`
  height: 32px;
  padding: 0 14px;
  background: ${p => p.active ? 'var(--accent)' : 'var(--bg-card)'};
  border: 1px solid ${p => p.active ? 'var(--accent)' : 'var(--border)'};
  color: ${p => p.active ? '#fff' : 'var(--text-secondary)'};
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
  &:hover {
    background: ${p => p.active ? 'var(--accent-hover)' : 'var(--bg-hover)'};
    border-color: var(--accent);
    color: var(--text-primary);
  }
`;
