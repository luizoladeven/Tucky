import fs from 'fs';
import path from 'path';

function search(dir: string) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) {
      if (f !== 'node_modules' && f !== '.git' && f !== 'dist') search(full);
    } else {
      try {
        const txt = fs.readFileSync(full, 'utf8');
        if (txt.includes('billing_status')) {
          console.log(`Found billing_status in: ${full}`);
        }
      } catch (e) {}
    }
  }
}
search('src');
