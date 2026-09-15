const fs = require('fs');
let code = fs.readFileSync('server/db.ts', 'utf8');

code = code.replace(
  /async getCollections\(userId: string\) \{[\s\S]*?return res\.rows; \/\/ we will fix mapping in methods manually\n\s*\}/,
  `async getCollections(userId: string) {
    const res = await this.pool.query('SELECT * FROM collections WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return res.rows.map(mapCollectionRow);
  }`
);

code = code.replace(
  /async getLinks\(userId: string, collectionId\?: string\) \{[\s\S]*?return res\.rows; \/\/ we will fix mapping in methods manually\n\s*\}/,
  `async getLinks(userId: string, collectionId?: string) {
    let q = 'SELECT * FROM links WHERE user_id = $1';
    let params: any[] = [userId];
    if (collectionId) {
      q += ' AND collection_id = $2';
      params.push(collectionId);
    }
    q += ' ORDER BY is_pinned DESC, created_at DESC';
    const res = await this.pool.query(q, params);
    return res.rows.map(mapLinkRow);
  }`
);

// Add searchLibrary
const searchMethod = `
  async searchLibrary(userId: string, query: string, tag?: string, filter?: string) {
    let linkQuery = 'SELECT * FROM links WHERE user_id = $1';
    let params: any[] = [userId];
    let idx = 2;

    if (tag) {
      linkQuery += \` AND $$\{idx\} = ANY(tags)\`;
      params.push(tag);
      idx++;
    }

    if (filter === 'pinned') {
      linkQuery += \` AND is_pinned = TRUE\`;
    }

    if (query) {
      const q = \`%\${query.toLowerCase()}%\`;
      linkQuery += \` AND (
        LOWER(title) LIKE $$\{idx\} OR 
        LOWER(url) LIKE $$\{idx\} OR 
        LOWER(domain) LIKE $$\{idx\} OR 
        LOWER(description) LIKE $$\{idx\} OR 
        LOWER(notes) LIKE $$\{idx\} OR 
        EXISTS (SELECT 1 FROM unnest(tags) AS t WHERE LOWER(t) LIKE $$\{idx\})
      )\`;
      params.push(q);
      idx++;
    }

    linkQuery += ' ORDER BY is_pinned DESC, created_at DESC';

    const linksRes = await this.pool.query(linkQuery, params);

    let colQuery = 'SELECT * FROM collections WHERE user_id = $1';
    let colParams: any[] = [userId];
    let colIdx = 2;

    if (query) {
       const q = \`%\${query.toLowerCase()}%\`;
       colQuery += \` AND LOWER(name) LIKE $$\{colIdx\}\`;
       colParams.push(q);
    }
    
    colQuery += ' ORDER BY created_at DESC';
    const colsRes = await this.pool.query(colQuery, colParams);

    return {
      links: linksRes.rows.map(mapLinkRow),
      collections: colsRes.rows.map(mapCollectionRow)
    };
  }
`;

if (!code.includes('searchLibrary(')) {
  code = code.replace(/async getTags/, searchMethod + '\n  async getTags');
}

fs.writeFileSync('server/db.ts', code);
