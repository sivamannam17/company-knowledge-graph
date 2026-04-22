const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');

let cachedGraph = null;
function loadGraphFromJSON() {
  if (cachedGraph) return cachedGraph;
  const raw = fs.readFileSync(path.join(__dirname, '../data/graph_data.json'), 'utf-8');
  cachedGraph = JSON.parse(raw);
  return cachedGraph;
}

let pool = null;
try { pool = require('../db/connection'); } catch {}

async function dbAvailable() {
  if (!pool) return false;
  try { await pool.query('SELECT 1'); return true; } catch { return false; }
}

// ── GET /api/nodes/top  ─────────────────────────────────────────────────
// Returns top N most connected nodes
router.get('/top', async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  try {
    if (await dbAvailable()) {
      const result = await pool.query(
        `SELECT ticker, name, sector, degree FROM nodes ORDER BY degree DESC LIMIT $1`, [limit]
      );
      return res.json(result.rows);
    }
    const graph = loadGraphFromJSON();
    const top = [...graph.nodes].sort((a, b) => b.degree - a.degree).slice(0, limit);
    res.json(top);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/nodes/:ticker ──────────────────────────────────────────────
router.get('/:ticker', async (req, res) => {
  const ticker = req.params.ticker.toUpperCase();
  try {
    if (await dbAvailable()) {
      const result = await pool.query(
        `SELECT * FROM nodes WHERE ticker = $1`, [ticker]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Node not found' });
      return res.json(result.rows[0]);
    }
    const graph = loadGraphFromJSON();
    const node = graph.nodes.find(n => n.ticker === ticker);
    if (!node) return res.status(404).json({ error: 'Node not found' });
    res.json(node);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/nodes/:ticker/neighbors ───────────────────────────────────
router.get('/:ticker/neighbors', async (req, res) => {
  const ticker = req.params.ticker.toUpperCase();
  const depth  = Math.min(parseInt(req.query.depth) || 1, 2);

  try {
    if (await dbAvailable()) {
      // 1st degree
      const edgesResult = await pool.query(`
        SELECT e.source, e.target, e.weight,
               n.ticker, n.name, n.sector, n.degree
        FROM edges e
        JOIN nodes n ON n.ticker = CASE WHEN e.source = $1 THEN e.target ELSE e.source END
        WHERE e.source = $1 OR e.target = $1
      `, [ticker]);

      const neighbors = edgesResult.rows.map(r => ({
        ticker:  r.ticker,
        name:    r.name,
        sector:  r.sector,
        degree:  r.degree,
        weight:  r.weight,
        edge: { source: r.source, target: r.target, weight: r.weight }
      }));

      if (depth === 2) {
        const neighborTickers = neighbors.map(n => n.ticker);
        const secondResult = await pool.query(`
          SELECT DISTINCT e.source, e.target, e.weight,
                 n.ticker, n.name, n.sector, n.degree
          FROM edges e
          JOIN nodes n ON n.ticker = CASE WHEN e.source = ANY($1) THEN e.target ELSE e.source END
          WHERE (e.source = ANY($1) OR e.target = ANY($1))
            AND e.source != $2 AND e.target != $2
        `, [neighborTickers, ticker]);
        return res.json({ node: ticker, neighbors, secondDegree: secondResult.rows, depth });
      }

      return res.json({ node: ticker, neighbors, depth });
    }

    // JSON fallback
    const graph = loadGraphFromJSON();
    const edges = graph.edges.filter(e => e.source === ticker || e.target === ticker);
    const neighborTickers = edges.map(e => e.source === ticker ? e.target : e.source);
    const neighborNodes = graph.nodes.filter(n => neighborTickers.includes(n.ticker));
    const neighbors = neighborNodes.map(n => ({
      ...n,
      weight: edges.find(e => e.source === n.ticker || e.target === n.ticker)?.weight || 1
    }));
    res.json({ node: ticker, neighbors, depth });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
