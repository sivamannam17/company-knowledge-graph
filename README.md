# Company Knowledge Graph Explorer

An interactive web portal for exploring 5,700+ companies and 24,500+ relationships from the Global Predictions company knowledge graph.

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Node.js + Express.js                |
| Database | PostgreSQL (with JSON fallback)     |
| Frontend | React + Cytoscape.js                |
| Charts   | Recharts                            |
| Styling  | Styled-components + CSS variables   |

## Features

- **Interactive Graph** — pan, zoom, click nodes on the full 5,700-node network
- **Sector Filtering** — filter the graph to one sector (Technology, Healthcare, etc.)
- **Live Search** — search by ticker or company name with instant results
- **Node Detail Panel** — click any company to see info + all connected companies
- **1st / 2nd Degree Neighbors** — explore direct and indirect relationships
- **Relationship Strength** — edge weights visualised as bar widths
- **Statistics Dashboard** — pie & bar charts of sector distribution + top connected nodes
- **Most Connected Sidebar** — ranked list of hubs in the network

---

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8+
- PostgreSQL 14+ (optional — app works with JSON fallback without DB)

---

### 1. Clone / unzip the project

```bash
cd company-graph
```

### 2. Set up environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

### 3. (Optional) Import data into PostgreSQL

```bash
# Install Python deps
pip3 install networkx psycopg2-binary python-dotenv

# Create the database
createdb company_graph

# Run importer (point to your .pkl file)
python3 server/scripts/import_graph.py /path/to/company_knowledge_graph.pkl
```

> **Skip PostgreSQL?** The app automatically falls back to the bundled `server/data/graph_data.json` file — no database needed.

### 4. Install Node dependencies

```bash
# From project root
npm run install:all
```

### 5. Start the app

```bash
# Starts both server (port 5000) and React client (port 3000) concurrently
npm run dev
```

Open **http://localhost:3000**

---

## API Endpoints

| Method | Endpoint                         | Description                        |
|--------|----------------------------------|------------------------------------|
| GET    | `/api/graph`                     | Full graph (nodes + edges)         |
| GET    | `/api/graph?sector=Technology`   | Filtered by sector                 |
| GET    | `/api/graph/sectors`             | All sectors with counts            |
| GET    | `/api/nodes/top`                 | Top 20 most-connected nodes        |
| GET    | `/api/nodes/:ticker`             | Single company details             |
| GET    | `/api/nodes/:ticker/neighbors`   | Connected companies (depth=1 or 2) |
| GET    | `/api/search?q=apple`            | Search by ticker or name           |
| GET    | `/api/stats`                     | Graph-wide statistics              |

---

## Project Structure

```
company-graph/
├── .env                         # Environment variables
├── package.json                 # Root scripts (dev, install:all)
├── server/
│   ├── server.js                # Express entry point
│   ├── data/
│   │   └── graph_data.json      # Pre-exported graph (JSON fallback)
│   ├── db/
│   │   ├── connection.js        # PostgreSQL pool
│   │   └── schema.sql           # Table definitions + indexes
│   ├── routes/
│   │   ├── graph.js             # /api/graph
│   │   ├── nodes.js             # /api/nodes
│   │   ├── search.js            # /api/search
│   │   └── stats.js             # /api/stats
│   └── scripts/
│       └── import_graph.py      # .pkl → PostgreSQL importer
└── client/
    ├── public/index.html
    └── src/
        ├── App.jsx              # Root layout
        ├── index.js
        ├── index.css            # Global design tokens
        ├── utils/
        │   ├── api.js           # Fetch helpers
        │   └── colors.js        # Sector → colour mapping
        └── components/
            ├── GraphView.jsx    # Cytoscape canvas
            ├── TopBar.jsx       # Header + search
            ├── Sidebar.jsx      # Sector filters + top nodes
            ├── NodePanel.jsx    # Selected node details
            └── StatsPanel.jsx   # Statistics overlay
```

---

## Design Decisions

1. **JSON Fallback** — The server reads `graph_data.json` when PostgreSQL is unavailable, so the app works out-of-the-box without any database setup.

2. **Preset layout** — Node positions from the original `.pkl` file (computed by NetworkX spring layout) are reused directly, giving a stable, meaningful layout without re-computing.

3. **Pagination** — The `/api/graph` endpoint defaults to 1,500 nodes for performance; clients can increase the limit or filter by sector.

4. **Cytoscape haystack edges** — The haystack curve style renders 24k+ edges much faster than bezier curves.

5. **Degree-scaled nodes** — Node size is mapped to degree (connection count), making hubs immediately visible.
