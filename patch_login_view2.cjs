const fs = require('fs');
let code = fs.readFileSync('src/components/LoginView.tsx', 'utf8');

code = code.replace(
  /<span>\{isBR \? 'PT-BR' : 'EN-US'\}<\/span>\n\s*<\/button>\n\s*<\/div>/,
  `<span>{isBR ? 'PT-BR' : 'EN-US'}</span>\n        </button>\n      </div>\n      </div>`
);
fs.writeFileSync('src/components/LoginView.tsx', code);
