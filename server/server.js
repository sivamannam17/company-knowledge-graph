require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const graphRoutes  = require('./routes/graph');
const nodesRoutes  = require('./routes/nodes');
const searchRoutes = require('./routes/search');
const statsRoutes  = require('./routes/stats');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());  

// ── API Routes ──────────────────────────────────────────────────────────────
app.use('/api/graph',  graphRoutes);
app.use('/api/nodes',  nodesRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/stats',  statsRoutes);

// ── Serve React build in production ─────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  app.get('*', (req, res) =>
    res.sendFile(path.join(__dirname, '../client/build/index.html'))
  );
}

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
