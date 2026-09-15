const fs = require('fs');
let code = fs.readFileSync('src/components/LibrarySearchView.tsx', 'utf8');

code = code.replace(
  /const \[activeFilter, setActiveFilter\] = useState<LibraryFilter>\('all'\);\n  const \[searchResults, setSearchResults\] = useState<\(\{links: LinkItem\[\], collections: Collection\[\]\}\) \| null>\(null\);\n  const \[isSearchingBackend, setIsSearchingBackend\] = useState\(false\);/,
  `const [activeFilter, setActiveFilter] = useState<LibraryFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<{links: LinkItem[], collections: Collection[]} | null>(null);
  const [isSearchingBackend, setIsSearchingBackend] = useState(false);`
);

code = code.replace(
  /const \[selectedTag, setSelectedTag\] = useState<string \| null>\(null\);\n/,
  ''
);

fs.writeFileSync('src/components/LibrarySearchView.tsx', code);
