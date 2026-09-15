const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /app\.post\('\/api\/reset', requireUser, async \(req: any, res\) => \{\n  try \{\n    await db\.resetAll\(req\.userId\);\n    res\.json\(\{ success: true \}\);\n\n\nasync function startServer\(\)/,
  `app.post('/api/reset', requireUser, async (req: any, res) => {
  try {
    await db.resetAll(req.userId);
    res.json({ success: true });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

async function startServer()`
);

fs.writeFileSync('server.ts', code);
