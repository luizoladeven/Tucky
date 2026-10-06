import fs from 'fs';

const content = fs.readFileSync('src/App.tsx', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.toLowerCase().includes('billing') || l.toLowerCase().includes('status')) {
    console.log(`Line ${i+1}: ${l}`);
  }
});
