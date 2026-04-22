"""
import_graph.py  —  One-time script to import the .pkl graph into PostgreSQL.

Usage:
    python3 server/scripts/import_graph.py [path/to/company_knowledge_graph.pkl]

Requirements:
    pip3 install networkx psycopg2-binary python-dotenv
"""

import os, sys, pickle
import psycopg2
from psycopg2.extras import execute_batch
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))

DB_CONFIG = {
    'host':     os.getenv('DB_HOST', 'localhost'),
    'port':     int(os.getenv('DB_PORT', 5432)),
    'dbname':   os.getenv('DB_NAME', 'company_graph'),
    'user':     os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', ''),
}

PKL_PATH = sys.argv[1] if len(sys.argv) > 1 else 'company_knowledge_graph.pkl'

def load_graph(path):
    with open(path, 'rb') as f:
        return pickle.load(f)

def create_tables(cur):
    schema_path = os.path.join(os.path.dirname(__file__), '../db/schema.sql')
    with open(schema_path) as f:
        cur.execute(f.read())

def import_data(graph):
    conn = psycopg2.connect(**DB_CONFIG)
    conn.autocommit = False
    cur = conn.cursor()

    print('Creating tables...')
    create_tables(cur)
    conn.commit()

    print(f'Inserting {graph.number_of_nodes()} nodes...')
    node_rows = []
    for node, data in graph.nodes(data=True):
        ticker      = str(node).strip()
        name        = data.get('name') or ticker
        sector      = data.get('sector') or 'Unknown'
        series_type = data.get('series_type') or ''
        category    = data.get('category') or ''
        country     = data.get('country') or ''
        pos         = data.get('pos', [0.0, 0.0])
        pos_x       = float(pos[0]) if hasattr(pos, '__len__') else 0.0
        pos_y       = float(pos[1]) if hasattr(pos, '__len__') and len(pos) > 1 else 0.0
        degree      = graph.degree(node)
        node_rows.append((ticker, name, sector, series_type, category, country, pos_x, pos_y, degree))

    execute_batch(cur, """
        INSERT INTO nodes (ticker, name, sector, series_type, category, country, pos_x, pos_y, degree)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (ticker) DO UPDATE SET
            name=EXCLUDED.name, sector=EXCLUDED.sector,
            series_type=EXCLUDED.series_type, category=EXCLUDED.category,
            country=EXCLUDED.country, pos_x=EXCLUDED.pos_x,
            pos_y=EXCLUDED.pos_y, degree=EXCLUDED.degree
    """, node_rows, page_size=500)
    conn.commit()
    print(f'  checkmark {len(node_rows)} nodes inserted')

    print(f'Inserting {graph.number_of_edges()} edges...')
    edge_rows = [(str(s), str(t), float(d.get('weight', 1.0)))
                 for s, t, d in graph.edges(data=True)]

    execute_batch(cur, """
        INSERT INTO edges (source, target, weight) VALUES (%s, %s, %s)
        ON CONFLICT (source, target) DO UPDATE SET weight=EXCLUDED.weight
    """, edge_rows, page_size=500)
    conn.commit()
    print(f'  checkmark {len(edge_rows)} edges inserted')

    cur.close()
    conn.close()
    print('\nImport complete! You can now start the server.')

if __name__ == '__main__':
    print(f'Loading graph from: {PKL_PATH}')
    G = load_graph(PKL_PATH)
    print(f'Graph loaded: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges')
    import_data(G)
