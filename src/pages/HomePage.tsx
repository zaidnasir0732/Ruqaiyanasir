import { ImageWithFallback } from '../components/ImageWithFallback';
import { useStore } from '../context/StoreContext';
import {
  HERO_IMAGE,
  IMG_BIRYANI,
  IMG_CHINESE,
  IMG_CURRIES,
  IMG_KEBABS,
} from '../data/seedMenu';
import { MenuCategory } from '../types';

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function HomePage() {
  const { menuItems, kitchenSettings, navigate, addToCart } = useStore();

  const availableCount = menuItems.filter((i) => i.available).length;
  const featuredIds = ['chicken-biryani', 'butter-chicken', 'galouti-kebab'];
  const featuredDishes = featuredIds
    .map((id) => menuItems.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const categoryCards: {
    title: string;
    cat: MenuCategory;
    img: string;
    desc: string;
  }[] = [
    {
      title: 'Dum Biryanis',
      cat: 'Biryani',
      img: IMG_BIRYANI,
      desc: 'Chicken, Mutton & Veg saffron handi biryanis from ₹179',
    },
    {
      title: 'Royal Curries',
      cat: 'Curries',
      img: IMG_CURRIES,
      desc: 'Butter Chicken, Korma, Handi, Shahi Paneer & Dal Makhani',
    },
    {
      title: 'Kebabs & Tandoor',
      cat: 'Kebabs',
      img: IMG_KEBABS,
      desc: 'Galouti, Seekh, Chicken Tikka & Charcoal Tandoori',
    },
    {
      title: 'Chinese & Breads',
      cat: 'Chinese',
      img: IMG_CHINESE,
      desc: 'Fried Rice, Hakka Noodles, Garlic Naan & Desserts',
    },
  ];

  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg py-section-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="w-2 h-2 rounded-full bg-success shrink-0" />
              <span className="font-body text-label-md text-light-on-surface dark:text-warm-cream">
                Delhi Home Delivery Only • {formatTime12h(kitchenSettings.openingTime)} –{' '}
                {formatTime12h(kitchenSettings.closingTime)}
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Royal Mughlai Craft, Delivered Warm to Your Table
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              Slow-cooked saffron biryanis, melt-in-mouth Lucknowi galouti kebabs, and velvet North Indian curries prepared fresh in our Delhi cloud kitchen. Order directly with zero aggregator markups.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => navigate('menu', { category: 'All' })}
                className="inline-flex items-center gap-gutter-sm px-gutter-xl py-3.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-body text-label-lg">Explore Full Menu</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('dish-detail', { dishId: 'chicken-biryani' })}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-body text-label-lg">Customize Awadhi Biryani</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                  ₹179
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Biryanis starting from
                </p>
              </div>
              <div>
                <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                  35–45m
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Select Delhi zones
                </p>
              </div>
              <div>
                <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
                  Direct
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Razorpay, UPI &amp; COD
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
              <ImageWithFallback
                src={HERO_IMAGE}
                alt="Ruqaiya Kitchen royal Mughlai dastarkhwan featuring saffron biryani, charcoal kebabs, and garlic naan"
                className="w-full h-[420px] lg:h-[480px] object-cover"
              />
              <div className="p-gutter-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md">
                <div>
                  <p className="font-body text-label-md text-light-primary dark:text-dark-primary">
                    Signature Dastarkhwan
                  </p>
                  <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Awadhi Chicken Dum Biryani &amp; Galouti Platter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('dish-detail', { dishId: 'chicken-biryani' })}
                  className="px-gutter-md py-2 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold text-label-md transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Dish
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offers Banner */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md shrink-0"
              aria-hidden="true"
            >
              loyalty
            </span>
            <div>
              <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                Direct Order Privilege
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-balance">
                Use code{' '}
                <span className="font-mono text-light-primary dark:text-dark-primary">ROYAL10</span>{' '}
                for 10% off orders above ₹599
              </p>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md shrink-0"
              aria-hidden="true"
            >
              local_shipping
            </span>
            <div>
              <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                Complimentary Delivery
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Free delivery across eligible Delhi zones over ₹
                {kitchenSettings.freeDeliveryThreshold}
              </p>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md shrink-0"
              aria-hidden="true"
            >
              verified
            </span>
            <div>
              <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                Freshly Sealed Handis
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Zero third-party commissions; 100% kitchen-to-door
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cuisine Categories */}
      <section className="max-w-7xl mx-auto px-gutter-lg py-section-sm">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
          <div>
            <p className="font-body text-label-md text-light-primary dark:text-dark-primary">
              Curated Chapters
            </p>
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface">
              Explore Our Kitchen
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('menu', { category: 'All' })}
            className="font-body text-label-lg text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
          >
            View All {availableCount} Dishes →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {categoryCards.map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={() => navigate('menu', { category: c.cat })}
              className="h-full text-left rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold overflow-hidden flex flex-col transition duration-card-hover cursor-pointer"
            >
              <ImageWithFallback src={c.img} alt={c.title} className="w-full h-44 object-cover" />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {c.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {c.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Dishes */}
      <section className="max-w-7xl mx-auto px-gutter-lg py-section-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
          <div>
            <p className="font-body text-label-md text-light-primary dark:text-dark-primary">
              Most Ordered in Delhi
            </p>
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface">
              Signature Selections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('menu', { category: 'All' })}
            className="px-gutter-lg py-2.5 rounded-md border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold text-label-lg transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Full Menu
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {featuredDishes.map((dish) => (
            <article
              key={dish.id}
              className="h-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => navigate('dish-detail', { dishId: dish.id })}
                  className="block w-full overflow-hidden text-left cursor-pointer"
                >
                  <ImageWithFallback
                    src={dish.img}
                    alt={dish.name}
                    className="w-full h-52 object-cover hover:scale-105 transition duration-card-hover"
                  />
                </button>
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border ${
                          dish.veg ? 'border-veg' : 'border-non-veg'
                        } flex items-center justify-center shrink-0`}
                        title={dish.veg ? 'Vegetarian' : 'Non-Vegetarian'}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            dish.veg ? 'bg-veg' : 'bg-non-veg'
                          }`}
                        />
                      </span>
                      <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {dish.name}
                      </h3>
                    </div>
                    <span className="font-body text-title-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      ₹{dish.price}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {dish.desc}
                  </p>
                </div>
              </div>
              <footer className="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('dish-detail', { dishId: dish.id })}
                  className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                >
                  Customize
                </button>
                <button
                  type="button"
                  disabled={!dish.available}
                  onClick={() =>
                    addToCart({ id: dish.id, name: dish.name, price: dish.price }, 1, true)
                  }
                  className="px-gutter-md py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 transition duration-state-change disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {dish.available ? 'Add to Cart' : 'Sold Out'}
                </button>
              </footer>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
