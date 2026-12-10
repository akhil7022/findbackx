import { useState } from 'react';

const FILTER_CATEGORIES = [
  'All',
  'Clothing',
  'Electronics',
  'Bags',
  'ID & Cards',
  'Keys',
  'Jewellery',
  'Books & Stationery',
  'Sports',
  'Other'
];

export default function SearchBar({ onSearch, placeholder = 'Search items...' }) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const triggerSearch = (nextQuery = query, nextCategory = activeCategory) => {
    if (onSearch) {
      onSearch(nextQuery, nextCategory === 'All' ? '' : nextCategory);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    triggerSearch(query, activeCategory);
  };

  const handleClear = () => {
    setQuery('');
    triggerSearch('', activeCategory);
  };

  const handleCategoryClick = (category) => {
    setActiveCategory(category);
    triggerSearch(query, category);
  };

  return (
    <div className="search-bar">
      <search>
        <form onSubmit={handleSearch} className="search-bar-form">
          <div className="search-bar-input-wrapper">
            <svg
              className="search-bar-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="search-bar-input"
              aria-label="Search items"
              autocorrect="off"
              spellcheck={false}
            />
            {query && (
              <button
                type="button"
                onClick={handleClear}
                className="header-search-clear"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary search-bar-btn">
            Search
          </button>
        </form>
      </search>

      <div className="search-bar-filters" role="group" aria-label="Filter by category">
        {FILTER_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => handleCategoryClick(category)}
            className={`search-bar-filter ${activeCategory === category ? 'active' : ''}`}
            aria-pressed={activeCategory === category}
          >
            {category}
          </button>
        ))}
      </div>
    </div>
  );
}