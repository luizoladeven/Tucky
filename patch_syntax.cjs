const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /app\.post\('\/api\/backup\/import', requireUser, async \(req: any, res\) => \{[\s\S]*?\}\);/g,
  ""
);

code = code.replace(
  /  \} catch\(e: any\) \{ res\.status\(500\)\.json\(\{ error: e\.message \}\); \}\n\}\);/g,
  ""
);

fs.writeFileSync('server.ts', code);
