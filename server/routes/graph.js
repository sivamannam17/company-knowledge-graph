const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');

// Helper: load from JSON fallback (used when DB is not available)
let cachedGraph = null;
function loadGraphFromJSON() {
  if (cachedGraph) return cachedGraph;
  const jsonPath = path.join(__dirname, '../data/graph_data.json');
  const raw = fs.readFileSync(jsonPath, 'utf-8');
  cachedGraph = JSON.parse(raw);
  return cachedGraph;
}

// Try DB, fall back to JSON gracefully
let pool = null;
try {
  pool = require('../db/connection');
} catch (e) {
  console.warn('DB not available, using JSON data source');
}

async function dbAvailable() {
  if (!pool) return false;
  try {
    await pool.query('SELECT 1');
    return true;
  } catch { return false; }
}

// ── GET /api/graph ────────────────────────────────────────────────────────
// Returns full graph. Supports ?sector=Technology&limit=500&offset=0
router.get('/', async (req, res) => {
  const { sector, limit = 2000, offset = 0 } = req.query;

  try {
    if (await dbAvailable()) {
      let nodeQuery = `SELECT ticker, name, sector, country, pos_x, pos_y, degree FROM nodes`;
      const params = [];
      if (sector && sector !== 'all') {
        params.push(sector);
        nodeQuery += ` WHERE sector = $${params.length}`;
      }
      nodeQuery += ` ORDER BY degree DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(parseInt(limit), parseInt(offset));

      const nodesResult = await pool.query(nodeQuery, params);
      const tickerSet = new Set(nodesResult.rows.map(n => n.ticker));

      let edgeQuery = `SELECT source, target, weight FROM edges WHERE source = ANY($1) AND target = ANY($2)`;
      const tickerArr = Array.from(tickerSet);
      const edgesResult = await pool.query(edgeQuery, [tickerArr, tickerArr]);

      return res.json({
        nodes: nodesResult.rows,
        edges: edgesResult.rows,
        total: nodesResult.rows.length,
      });
    }

    // JSON fallback
    const graph = loadGraphFromJSON();
    let nodes = graph.nodes;
    if (sector && sector !== 'all') {
      nodes = nodes.filter(n => n.sector === sector);
    }
    const tickerSet = new Set(nodes.map(n => n.ticker));
    const edges = graph.edges.filter(e => tickerSet.has(e.source) && tickerSet.has(e.target));

    // Paginate nodes for large graphs (keep all edges for context)
    const paginated = nodes.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

    res.json({ nodes: paginated, edges, total: nodes.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/graph/sectors ───────────────────────────────────────────────
router.get('/sectors', async (req, res) => {
  try {
    if (await dbAvailable()) {
      const result = await pool.query(
        `SELECT sector, COUNT(*) as count FROM nodes GROUP BY sector ORDER BY count DESC`
      );
      return res.json(result.rows);
    }
    const graph = loadGraphFromJSON();
    const counts = {};
    graph.nodes.forEach(n => { counts[n.sector] = (counts[n.sector] || 0) + 1; });
    const sectors = Object.entries(counts)
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count);
    res.json(sectors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
