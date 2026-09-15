const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const searchEndpoint = `
app.get('/api/search', requireUser, async (req: any, res) => {
  try {
    const query = req.query.q as string || '';
    const tag = req.query.tag as string || '';
    const filter = req.query.filter as string || '';
    
    const results = await db.searchLibrary(req.userId, query, tag, filter);
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
`;

if (!code.includes("app.get('/api/search'")) {
  code = code.replace(/app\.get\('\/api\/tags'/, searchEndpoint + "\napp.get('/api/tags'");
}

fs.writeFileSync('server.ts', code);
