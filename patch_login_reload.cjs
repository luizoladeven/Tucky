const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/onSuccess=\{\(userData\) => \{[\s\S]*?showToast[^\n]*\n\s*\}\}/, 
`onSuccess={async (userData) => {
          if (userData.name) {
            updateUserId(userData.name);
          }
          try {
            const state = await api.getState();
            setCollections(state.collections || []);
            setLinks(state.links || []);
            setTags(state.tags || []);
            if (state.settings) {
              setSettings(state.settings);
            }
          } catch(e) {}
          setViewMode('app');
          showToast(isBR ? \`Bem-vindo, \${userData.name}!\` : \`Welcome, \${userData.name}!\`);
        }}`);

fs.writeFileSync('src/App.tsx', code);
