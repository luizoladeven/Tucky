const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Remove LandingTab import
code = code.replace(/import \{ LandingTab \} from '.\/components\/landing\/landingAssets';\n/g, '');

// Change viewMode state
code = code.replace(/const \[viewMode, setViewMode\] = useState<'login' \| 'landing' \| 'app'>\('login'\);/g, "const [viewMode, setViewMode] = useState<'login' | 'app'>('login');");
code = code.replace(/const \[landingInitialTab, setLandingInitialTab\] = useState<LandingTab>\('home'\);\n/g, '');

// Remove landing view block
code = code.replace(/\/\/ If in Landing Page mode, render the full marketing website v2\.0\n\s*if \(viewMode === 'landing'\) \{[\s\S]*?\}\n/g, '');

// Remove landing buttons from App
code = code.replace(/onBackToLanding=\{\(\) => \{[\s\S]*?\}\}/g, 'onBackToLanding={() => setViewMode("login")}');
code = code.replace(/onNavigateLandingTab=\{\(tab\) => \{[\s\S]*?\}\}/g, '');

// Remove floating pill
code = code.replace(/<button\s+onClick=\{\(\) => \{\s*setLandingInitialTab\('home'\);\s*setViewMode\('landing'\);\s*\}\}[\s\S]*?<\/button>/g, '');
fs.writeFileSync('src/App.tsx', code);
