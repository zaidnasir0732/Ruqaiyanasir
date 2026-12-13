import { useMemo, useState } from 'react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useStore } from '../context/StoreContext';
import { MenuCategory } from '../types';

const CATEGORIES: { id: MenuCategory | 'All'; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Biryani', label: 'Biryani' },
  { id: 'Curries', label: 'Mughlai & North Indian' },
  { id: 'Kebabs', label: 'Kebabs & Tandoor' },
  { id: 'Chinese', label: 'Indo-Chinese' },
  { id: 'Breads', label: 'Breads' },
  { id: 'Desserts', label: 'Desserts & Drinks' },
];

export function MenuPage() {
  const {
    menuItems,
    menuCategoryFilter,
    setMenuCategoryFilter,
    navigate,
    addToCart,
  } = useStore();

  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = menuItems.filter((item) => {
      if (menuCategoryFilter !== 'All' && item.cat !== menuCategoryFilter) return false;
      if (dietFilter === 'veg' && !item.veg) return false;
      if (dietFilter === 'non-veg' && item.veg) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortMode === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [menuItems, menuCategoryFilter, dietFilter, searchQuery, sortMode]);

  const availableCount = menuItems.filter((m) => m.available).length;

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-section-sm">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <p className="font-body text-label-md text-light-primary dark:text-dark-primary">
            {availableCount} Freshly Prepared Selections
          </p>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface">
            The Royal Menu
          </h1>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-gutter-md">
          <div className="relative min-w-[240px] flex-1 sm:flex-none">
            <span
              className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-md"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biryani, kebab, naan..."
              className="w-full rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-gutter-md py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
            />
          </div>

          <select
            id="menu-sort"
            aria-label="Sort menu items"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as typeof sortMode)}
            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
          >
            <option value="featured">Sort: Recommended</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Tabs & Dietary Filter */}
      <div className="py-gutter-lg flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {CATEGORIES.map((cat) => {
            const active = menuCategoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setMenuCategoryFilter(cat.id)}
                className={`px-gutter-md py-2 rounded-full text-label-md whitespace-nowrap shrink-0 transition duration-state-change cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => setDietFilter('all')}
            className={`px-gutter-md py-2 rounded-DEFAULT text-label-md whitespace-nowrap shrink-0 cursor-pointer border ${
              dietFilter === 'all'
                ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold text-light-on-surface dark:text-dark-on-surface'
                : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setDietFilter('veg')}
            className={`inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-DEFAULT text-label-md whitespace-nowrap shrink-0 cursor-pointer border ${
              dietFilter === 'veg'
                ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold text-light-on-surface dark:text-dark-on-surface'
                : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-veg shrink-0" />
            <span>Veg Only</span>
          </button>
          <button
            type="button"
            onClick={() => setDietFilter('non-veg')}
            className={`inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-DEFAULT text-label-md whitespace-nowrap shrink-0 cursor-pointer border ${
              dietFilter === 'non-veg'
                ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold text-light-on-surface dark:text-dark-on-surface'
                : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-non-veg shrink-0" />
            <span>Non-Veg</span>
          </button>
        </div>
      </div>

      {/* Menu Grid */}
      {filteredItems.length === 0 ? (
        <div className="py-section-sm text-center flex flex-col items-center gap-3">
          <p className="text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No dishes match your filter. Try clearing your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setMenuCategoryFilter('All');
              setDietFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-md border border-champagne-gold text-dark-primary text-label-md cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="h-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => navigate('dish-detail', { dishId: item.id })}
                  className="block w-full overflow-hidden text-left cursor-pointer"
                >
                  <ImageWithFallback
                    src={item.img}
                    alt={item.name}
                    className={`w-full h-48 object-cover hover:scale-105 transition duration-card-hover ${
                      !item.available ? 'opacity-50 grayscale' : ''
                    }`}
                  />
                </button>
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border ${
                          item.veg ? 'border-veg' : 'border-non-veg'
                        } flex items-center justify-center shrink-0`}
                        title={item.veg ? 'Vegetarian' : 'Non-Vegetarian'}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.veg ? 'bg-veg' : 'bg-non-veg'
                          }`}
                        />
                      </span>
                      <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {item.name}
                      </h2>
                    </div>
                    <span className="font-body text-title-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      ₹{item.price}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-balance">
                    {item.desc}
                  </p>
                </div>
              </div>
              <footer className="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('dish-detail', { dishId: item.id })}
                  className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                >
                  Customize
                </button>
                <button
                  type="button"
                  disabled={!item.available}
                  onClick={() =>
                    addToCart({ id: item.id, name: item.name, price: item.price }, 1, false)
                  }
                  className="px-gutter-md py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 transition duration-state-change disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.available ? `Add • ₹${item.price}` : 'Unavailable'}
                </button>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
