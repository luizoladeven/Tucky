const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /res\.json\(state\);[\s\n]*app\.post\('\/api\/backup\/import'/,
  "res.json(state);\n  } catch(e: any) { res.status(500).json({ error: e.message }); }\n});\n\napp.post('/api/backup/import'"
);

fs.writeFileSync('server.ts', code);
