import { useEffect, useMemo, useState } from 'react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useStore } from '../context/StoreContext';
import { HERO_IMAGE, IMG_BREADS } from '../data/seedMenu';

interface PortionOption {
  label: string;
  sublabel: string;
  price: number;
}

const ADDONS = [
  { id: 'raita', label: 'Burhani Garlic Raita (200ml)', price: 45 },
  { id: 'salan', label: 'Extra Saffron Mirchi Ka Salan', price: 60 },
  { id: 'garnish', label: 'Roasted Cashews & Kishmish Garnish', price: 50 },
];

const SPICE_LEVELS = ['Mild', 'Classic Awadhi', 'Teekha (Spicy)'];

export function DishDetailPage() {
  const { menuItems, selectedDishId, addToCart, navigate } = useStore();

  const dish = useMemo(
    () => menuItems.find((m) => m.id === selectedDishId) || menuItems[0],
    [menuItems, selectedDishId]
  );

  const portions: PortionOption[] = useMemo(() => {
    if (!dish) return [];
    if (dish.id === 'chicken-biryani') {
      return [
        { label: 'Regular (500g)', sublabel: 'Serves 1', price: dish.price },
        { label: 'Royal Handi (900g)', sublabel: 'Serves 2', price: 449 },
        { label: 'Family Pack (1.6kg)', sublabel: 'Serves 4', price: 799 },
      ];
    }
    if (dish.cat === 'Breads' || dish.cat === 'Desserts') {
      return [
        { label: 'Single Serving', sublabel: 'Serves 1', price: dish.price },
        { label: 'Twin Pack', sublabel: 'Serves 2', price: dish.price * 2 },
        { label: 'Family Box', sublabel: 'Serves 4', price: Math.round(dish.price * 3.8) },
      ];
    }
    return [
      { label: 'Regular', sublabel: 'Serves 1', price: dish.price },
      { label: 'Royal Handi', sublabel: 'Serves 2', price: Math.round(dish.price * 1.8) },
      { label: 'Family Pack', sublabel: 'Serves 4', price: Math.round(dish.price * 3.2) },
    ];
  }, [dish]);

  const galleryImages = useMemo(
    () => [dish?.img || HERO_IMAGE, HERO_IMAGE, IMG_BREADS],
    [dish?.img]
  );

  const [activeImage, setActiveImage] = useState(dish?.img || HERO_IMAGE);
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);
  const [selectedSpice, setSelectedSpice] = useState('Classic Awadhi');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (dish) {
      setActiveImage(dish.img);
      setSelectedPortionIdx(0);
      setSelectedSpice('Classic Awadhi');
      setSelectedAddons([]);
      setQty(1);
    }
  }, [dish]);

  if (!dish) {
    return (
      <div className="p-8 text-center">
        <p>Dish not found.</p>
        <button onClick={() => navigate('menu')} className="mt-4 px-4 py-2 bg-dark-primary text-dark-on-primary rounded">
          Back to Menu
        </button>
      </div>
    );
  }

  const currentPortion = portions[selectedPortionIdx] || portions[0];
  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const found = ADDONS.find((a) => a.id === id);
    return sum + (found ? found.price : 0);
  }, 0);

  const unitPrice = (currentPortion?.price ?? dish.price) + addonsTotal;
  const totalPrice = unitPrice * qty;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCommit = () => {
    if (!dish.available) return;
    const addonLabels = selectedAddons
      .map((id) => ADDONS.find((a) => a.id === id)?.label)
      .filter((x): x is string => Boolean(x));

    const portionText = currentPortion ? ` (${currentPortion.label})` : '';
    addToCart(
      {
        id: dish.id,
        name: `${dish.name}${portionText}`,
        price: unitPrice,
        portion: currentPortion?.label,
        spice: dish.cat === 'Desserts' ? undefined : selectedSpice,
        addons: addonLabels,
      },
      qty,
      false
    );
    navigate('checkout');
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-section-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Image Gallery & Ingredients */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
            <ImageWithFallback
              src={activeImage}
              alt={dish.name}
              className="w-full h-[380px] object-cover"
            />
          </div>

          <div className="grid grid-cols-3 gap-gutter-md">
            {galleryImages.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveImage(src)}
                className={`rounded-md overflow-hidden cursor-pointer ${
                  activeImage === src
                    ? 'border-2 border-champagne-gold'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold'
                }`}
              >
                <ImageWithFallback
                  src={src}
                  alt={`${dish.name} gallery view ${idx + 1}`}
                  className="w-full h-24 object-cover"
                />
              </button>
            ))}
          </div>

          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Key Ingredients
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dish.ingredients ||
                'Prepared fresh to order in our Delhi cloud kitchen with hand-roasted whole spices, saffron, and pure desi ghee.'}
            </p>
          </div>
        </div>

        {/* Right: Customizations & Add to Cart */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`w-3.5 h-3.5 rounded-sm border ${
                  dish.veg ? 'border-veg' : 'border-non-veg'
                } flex items-center justify-center`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${dish.veg ? 'bg-veg' : 'bg-non-veg'}`}
                />
              </span>
              <span className="font-body text-label-md text-light-primary dark:text-dark-primary">
                Chef&apos;s Signature • {dish.cat}
              </span>
            </div>

            <h1 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface">
              {dish.name}
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dish.desc}
            </p>

            <div className="flex items-center gap-gutter-md pt-gutter-xs">
              <span className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                ₹{unitPrice}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Inclusive of packaging • Taxes at checkout
              </span>
            </div>
          </div>

          {/* Portion Size */}
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
              Select Portion Size
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {portions.map((p, idx) => {
                const selected = idx === selectedPortionIdx;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setSelectedPortionIdx(idx)}
                    className={`p-gutter-md rounded-md text-left cursor-pointer ${
                      selected
                        ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-2 border-champagne-gold'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold'
                    }`}
                  >
                    <p className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {p.label.split(' (')[0]}
                    </p>
                    <p
                      className={`text-body-sm tabular-nums ${
                        selected
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      ₹{p.price} • {p.sublabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spice Level */}
          {dish.cat !== 'Desserts' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                Spice Level
              </h2>
              <div className="flex flex-wrap gap-gutter-sm">
                {SPICE_LEVELS.map((level) => {
                  const active = selectedSpice === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSelectedSpice(level)}
                      className={`px-gutter-md py-2 rounded-full text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add-ons */}
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
              Optional Accompaniments &amp; Add-ons
            </h2>
            <div className="flex flex-col gap-gutter-xs">
              {ADDONS.map((addon) => {
                const checked = selectedAddons.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className="flex items-center justify-between p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="rounded-sm text-champagne-gold focus:ring-champagne-gold"
                      />
                      <span className="text-body-md">{addon.label}</span>
                    </div>
                    <span className="text-label-lg text-light-primary dark:text-dark-primary tabular-nums">
                      +₹{addon.price}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add CTA */}
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
            <div className="inline-flex items-center rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-gutter-md py-3 text-title-md cursor-pointer"
              >
                -
              </button>
              <span className="px-gutter-md text-title-md tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => q + 1)}
                className="px-gutter-md py-3 text-title-md cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!dish.available}
              onClick={handleCommit}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition duration-state-change disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shopping_bag
              </span>
              <span className="font-body text-label-lg tabular-nums">
                {dish.available ? `Add to Cart — ₹${totalPrice}` : 'Currently Unavailable'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
