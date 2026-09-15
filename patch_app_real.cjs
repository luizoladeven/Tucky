const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("import { LandingView } from './components/landing/LandingView';")) {
  code = code.replace(
    /import \{ LoginView \} from '.\/components\/LoginView';/,
    "import { LoginView } from './components/LoginView';\nimport { LandingView } from './components/landing/LandingView';"
  );
}

// Update the type
code = code.replace(/useState<'login' \| 'app'>/g, "useState<'login' | 'landing' | 'app'>");

// When loading fails or no auth, show landing
code = code.replace(
  /if \(!authData\) \{\n\s*setViewMode\('login'\);/g,
  "if (!authData) {\n          setViewMode('landing');"
);

code = code.replace(
  /setViewMode\('login'\);\n\s*\}\n\s*finally/g,
  "setViewMode('landing');\n      } finally"
);

// Add the landing view render block
code = code.replace(
  /if \(viewMode === 'login'\) \{/,
  `if (viewMode === 'landing') {
    return <LandingView onOpenLogin={() => setViewMode('login')} />;
  }

  if (viewMode === 'login') {`
);

fs.writeFileSync('src/App.tsx', code);
