const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(/\{onNavigateLandingTab && \([\s\S]*?<\/>\n\s*\)\}/, '');

fs.writeFileSync('src/components/SettingsView.tsx', code);
