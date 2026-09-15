const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace(/\{\/\* Floating Quick Switchers[\s\S]*?<\/div>/, '');
fs.writeFileSync('src/App.tsx', code);
