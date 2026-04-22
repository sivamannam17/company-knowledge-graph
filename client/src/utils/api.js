const BASE = process.env.REACT_APP_API_URL || '';

async function apiFetch(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export function fetchGraph({ sector = 'all', limit = 1500, offset = 0 } = {}) {
  const params = new URLSearchParams({ sector, limit, offset });
  return apiFetch(`/api/graph?${params}`);
}

export function fetchStats() {
  return apiFetch('/api/stats');
}

export function fetchSectors() {
  return apiFetch('/api/graph/sectors');
}

export function fetchNode(ticker) {
  return apiFetch(`/api/nodes/${ticker}`);
}

export function fetchNeighbors(ticker, depth = 1) {
  return apiFetch(`/api/nodes/${ticker}/neighbors?depth=${depth}`);
}

export function fetchSearch(q, limit = 20) {
  if (!q.trim()) return Promise.resolve([]);
  const params = new URLSearchParams({ q, limit });
  return apiFetch(`/api/search?${params}`);
}

export function fetchTopNodes(limit = 20) {
  return apiFetch(`/api/nodes/top?limit=${limit}`);
}
