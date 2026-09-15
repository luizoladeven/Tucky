const fs = require('fs');

let apiCode = fs.readFileSync('src/services/api.ts', 'utf8');
apiCode = apiCode.replace(
  /if \(!res\.ok\) throw new Error\('Failed to fetch state'\);/g,
  `if (!res.ok) {
      if (res.status === 401) throw new Error('Unauthorized');
      throw new Error('Failed to fetch state');
    }`
);
fs.writeFileSync('src/services/api.ts', apiCode);

let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(
  /console\.error\('Failed to load state:', err\);\n\s*setViewMode\('login'\);/g,
  `if (err instanceof Error && err.message === 'Unauthorized') {
          localStorage.removeItem('tucky_auth_user');
        } else {
          console.error('Failed to load state:', err);
        }
        setViewMode('login');`
);
fs.writeFileSync('src/App.tsx', appCode);

