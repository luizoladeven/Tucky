const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const importLogic = `
app.post('/api/backup/import', requireUser, async (req: any, res) => {
  try {
    const data = req.body;
    // Import collections
    if (data.collections && Array.isArray(data.collections)) {
      for (const col of data.collections) {
        try {
          await db.addCollection(req.userId, col);
        } catch (e) {
          // ignore duplicate or error for individual items
        }
      }
    }
    // Import links
    if (data.links && Array.isArray(data.links)) {
      for (const link of data.links) {
        try {
          await db.addLink(req.userId, link);
        } catch (e) {
        }
      }
    }
    // Import tags
    if (data.tags && Array.isArray(data.tags)) {
      for (const tag of data.tags) {
        await db.addTag(req.userId, tag);
      }
    }
    res.json({ success: true, state: await db.getState(req.userId) });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});
`;

code = code.replace(
  /app\.post\('\/api\/backup\/import', requireUser, async \(req: any, res\) => \{[\s\S]*?\}\);/,
  importLogic.trim()
);

fs.writeFileSync('server.ts', code);
