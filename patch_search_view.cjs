const fs = require('fs');
let code = fs.readFileSync('src/components/LibrarySearchView.tsx', 'utf8');

// add import
if (!code.includes("import { api } from '../services/api';")) {
  code = code.replace(/import \{ useI18n \}/, "import { api } from '../services/api';\nimport { useI18n }");
}

code = code.replace(/const \[activeFilter, setActiveFilter\] = useState<LibraryFilter>\('all'\);/, 
`const [activeFilter, setActiveFilter] = useState<LibraryFilter>('all');
  const [searchResults, setSearchResults] = useState<{links: LinkItem[], collections: Collection[]} | null>(null);
  const [isSearchingBackend, setIsSearchingBackend] = useState(false);
  
  React.useEffect(() => {
    if (!searchQuery.trim() && activeFilter === 'all' && !selectedTag) {
      setSearchResults(null);
      return;
    }
    
    const delayDebounceFn = setTimeout(() => {
      setIsSearchingBackend(true);
      api.searchLibrary(searchQuery.trim(), selectedTag || '', activeFilter === 'pinned' ? 'pinned' : '')
        .then(res => {
          setSearchResults(res);
        })
        .catch(console.error)
        .finally(() => setIsSearchingBackend(false));
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, activeFilter, selectedTag]);`);

code = code.replace(
  /const filteredCollections = useMemo\(\(\) => \{[\s\S]*?\}, \[collections, searchQuery\]\);/,
  `const filteredCollections = useMemo(() => {
    if (searchResults) return searchResults.collections;
    if (!searchQuery.trim()) return collections;
    return collections; // fallback, but handled by effect
  }, [collections, searchQuery, searchResults]);`
);

code = code.replace(
  /const filteredLinks = useMemo\(\(\) => \{[\s\S]*?\}, \[links, searchQuery, selectedTag, activeFilter\]\);/,
  `const filteredLinks = useMemo(() => {
    if (searchResults) return searchResults.links;
    return links.filter((l) => {
      if (selectedTag && !l.tags.includes(selectedTag)) return false;
      if (activeFilter === 'pinned' && !l.isPinned) return false;
      return true;
    });
  }, [links, searchQuery, selectedTag, activeFilter, searchResults]);`
);

fs.writeFileSync('src/components/LibrarySearchView.tsx', code);
