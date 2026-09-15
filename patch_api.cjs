const fs = require('fs');
let code = fs.readFileSync('src/services/api.ts', 'utf8');

const searchFunc = `
  async searchLibrary(query: string, tag?: string, filter?: string): Promise<{links: LinkItem[], collections: Collection[]}> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (tag) params.append('tag', tag);
    if (filter) params.append('filter', filter);
    
    const res = await fetch(\`\${API_BASE}/search?\${params.toString()}\`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to search');
    return res.json();
  },
`;

if (!code.includes("searchLibrary(")) {
  code = code.replace(/async updateSettings/, searchFunc + "\n  async updateSettings");
}

fs.writeFileSync('src/services/api.ts', code);
