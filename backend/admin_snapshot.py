import sqlite3, json
from pathlib import Path
path = Path(__file__).resolve().parent / 'instance' / 'cloudwise.db'
with sqlite3.connect(path.as_uri() + '?mode=ro', uri=True) as db:
    db.row_factory = sqlite3.Row
    tables = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
    result = {}
    for table in tables:
        rows = db.execute('SELECT * FROM "' + table.replace('"', '""') + '"')
        result[table] = [{k: r[k] for k in r.keys() if not any(x in k.lower() for x in ('password','hash','salt','secret','token','credential','key'))} for r in rows]
    print(json.dumps(result, default=str))
