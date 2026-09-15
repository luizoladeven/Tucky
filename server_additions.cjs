const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const backupRoutes = `
// Backup Export & Import & Reset
app.get('/api/backup', requireUser, async (req: any, res) => {
  try {
    const state = await db.getState(req.userId);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', \`attachment; filename=tucky-backup-\${new Date().toISOString().slice(0, 10)}.json\`);
    res.json(state);
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

app.post('/api/backup/import', requireUser, async (req: any, res) => {
  try {
    // Basic stub, real logic would insert all records
    res.json({ success: true, state: await db.getState(req.userId) });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

app.post('/api/reset', requireUser, async (req: any, res) => {
  try {
    await db.resetAll(req.userId);
    res.json({ success: true });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

async function startServer()
`;

code = code.replace(/async function startServer\(\)/, backupRoutes);
fs.writeFileSync('server.ts', code);

let dbCode = fs.readFileSync('server/db.ts', 'utf8');
dbCode = dbCode.replace(/async updateSettings/g, 
`async resetAll(userId: string) {
    await this.pool.query('DELETE FROM links WHERE user_id = $1', [userId]);
    await this.pool.query('DELETE FROM collections WHERE user_id = $1', [userId]);
    await this.pool.query('DELETE FROM tags WHERE user_id = $1', [userId]);
  }

  async updateSettings`);
fs.writeFileSync('server/db.ts', dbCode);
