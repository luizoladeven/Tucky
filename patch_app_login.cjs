const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace(/onBackToLanding=\{\(\) => setViewMode\("login"\)\}\n\s*onOpenAppDirectly=\{\(\) => setViewMode\('app'\)\}/g, '');
fs.writeFileSync('src/App.tsx', code);
