const fs = require('fs');
let code = fs.readFileSync('src/components/LoginView.tsx', 'utf8');
code = code.replace(/onBackToLanding\?: \(\) => void;\n\s*onOpenAppDirectly\?: \(\) => void;/g, '');
code = code.replace(/,\n\s*onBackToLanding,\n\s*onOpenAppDirectly,/g, '');
fs.writeFileSync('src/components/LoginView.tsx', code);
