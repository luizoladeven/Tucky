const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf8');

code = code.replace(/onNavigateLandingTab\?: \(tab: 'home' \| 'about' \| 'blog' \| 'terms' \| 'privacy' \| 'support'\) => void;/g, '');
code = code.replace(/onNavigateLandingTab,/g, '');

// Also remove landing page links in settings
code = code.replace(/\{!-- USER LOCATION & LANGUAGE IDENTIFIER --\}[\s\S]*?(?=\n\s*\{?\/\*)/, ''); // that regex might fail. I'll just remove the 'Landing Page' reference.

// Search for 'Landing Page'
code = code.replace(/<button[^>]*>\s*<Globe[^>]*\/>\s*<span[^>]*>\{isBR \? 'Site Oficial' : 'Official Site'\}<\/span>[\s\S]*?<\/button>/g, '');
code = code.replace(/onClick=\{\(\) => onNavigateLandingTab\?.*/g, '');

fs.writeFileSync('src/components/SettingsView.tsx', code);
