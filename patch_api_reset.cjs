const fs = require('fs');
let code = fs.readFileSync('src/services/api.ts', 'utf8');

code = code.replace(/async updateSettings/g, 
`async resetAll(): Promise<void> {
    const res = await fetch(\`\${API_BASE}/reset\`, { method: 'POST', headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to reset');
  },
  
  async importData(data: Partial<AppState>): Promise<AppState> {
    const res = await fetch(\`\${API_BASE}/backup/import\`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to import');
    return (await res.json()).state;
  },
  
  async updateSettings`);

fs.writeFileSync('src/services/api.ts', code);
