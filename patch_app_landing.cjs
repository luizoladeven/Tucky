const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add import if not present
if (!code.includes("import { LandingView } from './components/landing/LandingView';")) {
  code = code.replace(
    /import \{ LoginView \} from '.\/components\/LoginView';/,
    "import { LoginView } from './components/LoginView';\nimport { LandingView } from './components/landing/LandingView';"
  );
}

// Update state definition
code = code.replace(/const \[viewMode, setViewMode\] = useState<'login' \| 'app'>\('login'\);/g, "const [viewMode, setViewMode] = useState<'login' | 'landing' | 'app'>('landing');");
code = code.replace(/setViewMode\('login'\);/g, "setViewMode('landing');"); // In loadInitialData catch and !authData

// But we need to make sure the user can actually get to 'login' from 'landing'. 
// And we also want to preserve the setViewMode('login') when clicking sign out in settings.
// Let's refine the replace logic.

