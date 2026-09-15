const fs = require('fs');
let code = fs.readFileSync('server/db.ts', 'utf8');

const indexQueries = `
          CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);
          CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id);
          CREATE INDEX IF NOT EXISTS idx_links_collection_id ON links(collection_id);
          CREATE INDEX IF NOT EXISTS idx_links_is_pinned ON links(is_pinned);
          CREATE INDEX IF NOT EXISTS idx_tags_user_id ON tags(user_id);
`;

code = code.replace(
  /CREATE TABLE IF NOT EXISTS settings \([\s\S]*?\);\n/,
  `CREATE TABLE IF NOT EXISTS settings (
            user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            haptic_feedback BOOLEAN DEFAULT TRUE,
            reminders BOOLEAN DEFAULT FALSE,            
            is_pro BOOLEAN DEFAULT FALSE,
            theme TEXT DEFAULT 'cozy',
            locale TEXT DEFAULT 'pt-BR',
            country TEXT DEFAULT 'BR'
          );
${indexQueries}`
);

fs.writeFileSync('server/db.ts', code);
