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

// ── GET /api/stats ─────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    if (await dbAvailable()) {
      const [nodeCount, edgeCount, sectorDist, topNodes] = await Promise.all([
        pool.query('SELECT COUNT(*) FROM nodes'),
        pool.query('SELECT COUNT(*) FROM edges'),
        pool.query(`SELECT sector, COUNT(*) as count FROM nodes
                    WHERE sector IS NOT NULL AND sector != ''
                    GROUP BY sector ORDER BY count DESC`),
        pool.query(`SELECT ticker, name, sector, degree FROM nodes
                    ORDER BY degree DESC LIMIT 10`),
      ]);
      return res.json({
        totalNodes:   parseInt(nodeCount.rows[0].count),
        totalEdges:   parseInt(edgeCount.rows[0].count),
        sectorDistribution: sectorDist.rows,
        topNodes:     topNodes.rows,
      });
    }

    // JSON fallback
    const graph = loadGraphFromJSON();
    const sectorCounts = {};
    graph.nodes.forEach(n => {
      const s = n.sector || 'Unknown';
      sectorCounts[s] = (sectorCounts[s] || 0) + 1;
    });
    const sectorDistribution = Object.entries(sectorCounts)
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count);

    const topNodes = [...graph.nodes]
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 10);

    res.json({
      totalNodes: graph.nodes.length,
      totalEdges: graph.edges.length,
      sectorDistribution,
      topNodes,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
