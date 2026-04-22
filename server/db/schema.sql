-- ============================================================
--  Company Knowledge Graph Schema
-- ============================================================

CREATE TABLE IF NOT EXISTS nodes (
    id          SERIAL PRIMARY KEY,
    ticker      VARCHAR(20)  UNIQUE NOT NULL,
    name        VARCHAR(255),
    sector      VARCHAR(100) DEFAULT 'Unknown',
    series_type VARCHAR(50)  DEFAULT '',
    category    VARCHAR(100) DEFAULT '',
    country     VARCHAR(10)  DEFAULT '',
    pos_x       FLOAT        DEFAULT 0,
    pos_y       FLOAT        DEFAULT 0,
    degree      INTEGER      DEFAULT 0
);

CREATE TABLE IF NOT EXISTS edges (
    id      SERIAL PRIMARY KEY,
    source  VARCHAR(20) NOT NULL REFERENCES nodes(ticker) ON DELETE CASCADE,
    target  VARCHAR(20) NOT NULL REFERENCES nodes(ticker) ON DELETE CASCADE,
    weight  FLOAT DEFAULT 1.0,
    UNIQUE (source, target)
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_nodes_sector  ON nodes(sector);
CREATE INDEX IF NOT EXISTS idx_nodes_name    ON nodes USING gin(to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_nodes_ticker  ON nodes(ticker);
CREATE INDEX IF NOT EXISTS idx_edges_source  ON edges(source);
CREATE INDEX IF NOT EXISTS idx_edges_target  ON edges(target);
