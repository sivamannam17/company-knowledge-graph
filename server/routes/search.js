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

// ── GET /api/search?q=apple&limit=20 ───────────────────────────────────
router.get('/', async (req, res) => {
  const q     = (req.query.q || '').trim();
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  if (!q) return res.json([]);

  try {
    if (await dbAvailable()) {
      const result = await pool.query(`
        SELECT ticker, name, sector, degree
        FROM nodes
        WHERE ticker ILIKE $1 OR name ILIKE $2
        ORDER BY
          CASE WHEN ticker ILIKE $3 THEN 0 ELSE 1 END,
          degree DESC
        LIMIT $4
      `, [`${q}%`, `%${q}%`, q, limit]);
      return res.json(result.rows);
    }

    // JSON fallback — in-memory search
    const graph = loadGraphFromJSON();
    const qLower = q.toLowerCase();
    const results = graph.nodes
      .filter(n =>
        n.ticker.toLowerCase().startsWith(qLower) ||
        (n.name || '').toLowerCase().includes(qLower)
      )
      .sort((a, b) => {
        const aExact = a.ticker.toLowerCase() === qLower ? 0 : 1;
        const bExact = b.ticker.toLowerCase() === qLower ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return b.degree - a.degree;
      })
      .slice(0, limit);

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
