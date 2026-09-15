const fs = require('fs');
let code = fs.readFileSync('src/components/landing/LandingView.tsx', 'utf8');

code = code.replace(/<TuckyMascot size=\{20\} expression="idle" \/>/, '<TuckyMascot size={20} expression="happy" />');

fs.writeFileSync('src/components/landing/LandingView.tsx', code);
