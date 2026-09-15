const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/useEffect\(\(\) => \{[\s\S]*?\}, \[\]\);/, `useEffect(() => {
    async function loadInitialData() {
      try {
        const authData = localStorage.getItem('tucky_auth_user');
        if (!authData) {
          setViewMode('login');
          setIsLoading(false);
          return;
        }
        
        const state = await api.getState();
        setCollections(state.collections || []);
        setLinks(state.links || []);
        setTags(state.tags || []);
        if (state.settings) {
          setSettings(state.settings);
          if (state.settings.locale && state.settings.locale !== locale) {
            setLocale(state.settings.locale);
          }
        }
        setViewMode('app');
      } catch (err) {
        console.error('Failed to load state:', err);
        setViewMode('login');
      } finally {
        setIsLoading(false);
      }
    }

    // Check onboarding
    const hasSeen = localStorage.getItem('tucky_seen_onboarding_v2');
    if (!hasSeen) {
      setIsOnboardingOpen(true);
    }

    loadInitialData();
  }, []);`);

fs.writeFileSync('src/App.tsx', code);
