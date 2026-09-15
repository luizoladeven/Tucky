const fs = require('fs');
let code = fs.readFileSync('server/db.ts', 'utf8');

const mapCollectionRowCode = `
function mapCollectionRow(r: any) {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    icon: r.icon,
    parentId: r.parent_id || undefined,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}
function mapLinkRow(r: any) {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    description: r.description || '',
    imageUrl: r.image_url || undefined,
    favicon: r.favicon || undefined,
    domain: r.domain || 'link',
    collectionId: r.collection_id || '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    isPinned: Boolean(r.is_pinned),
    isNew: r.is_new !== null ? Boolean(r.is_new) : true,
    isVideo: Boolean(r.is_video),
    isSaving: Boolean(r.is_saving),
    notes: r.notes || '',
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}
`;

if (!code.includes('function mapCollectionRow')) {
  code = code.replace(/export class StorageService/, mapCollectionRowCode + '\nexport class StorageService');
}

code = code.replace(
  /collections: cols\.rows\.map\(\(r: any\) => \(\{[\s\S]*?\}\)\),/g,
  'collections: cols.rows.map(mapCollectionRow),'
);

code = code.replace(
  /links: lnks\.rows\.map\(\(r: any\) => \(\{[\s\S]*?\}\)\),/g,
  'links: lnks.rows.map(mapLinkRow),'
);

code = code.replace(
  /return res\.rows;/g,
  `return res.rows; // we will fix mapping in methods manually`
);

fs.writeFileSync('server/db.ts', code);
