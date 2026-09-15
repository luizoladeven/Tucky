const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace(/onOpenLanding=\{\(\) => \{\s*setLandingInitialTab\('home'\);\s*setViewMode\('landing'\);\s*\}\}/, '');
fs.writeFileSync('src/App.tsx', code);
