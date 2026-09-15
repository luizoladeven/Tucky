const fs = require('fs');
let code = fs.readFileSync('server/db.ts', 'utf8');

code = code.replace(
  /const id = `col-\$\{Date\.now\(\)\}-\$\{Math\.random\(\)\.toString\(36\)\.substring\(2, 6\)\}`;/,
  "const id = data.id || `col-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;"
);

code = code.replace(
  /const id = `link-\$\{Date\.now\(\)\}-\$\{Math\.random\(\)\.toString\(36\)\.substring\(2, 6\)\}`;/,
  "const id = data.id || `link-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;"
);

fs.writeFileSync('server/db.ts', code);
