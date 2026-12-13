import { ImageWithFallback } from '../components/ImageWithFallback';
import { HERO_IMAGE } from '../data/seedMenu';

export function AboutPage() {
  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-section-sm flex flex-col gap-section-sm">
      {/* Story Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <p className="font-body text-label-md text-light-primary dark:text-dark-primary">
            Our Heritage &amp; Craft
          </p>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">
            Slow-Cooked Delhi Hospitality, Delivered Fresh
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Founded in Delhi, Ruqaiya Kitchen is a dedicated cloud kitchen built around one promise: restaurant-grade Mughlai, North Indian, Biryani, Kebabs, and Indo-Chinese dishes prepared to order and delivered directly to your home—without dine-in markups or third-party compromises.
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Every handi is sealed with saffron-infused basmati, hand-roasted whole spices, and slow-simmered gravies using pure desi ghee and fresh local produce.
          </p>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="Ruqaiya Kitchen culinary spread"
            className="w-full h-[380px] object-cover"
          />
        </div>
      </section>

      {/* Kitchen Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <span
            className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md"
            aria-hidden="true"
          >
            skillet
          </span>
          <h2 className="font-headline text-headline-md">Made Fresh to Order</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No pre-cooked shortcuts. Biryanis are finished on dum and kebabs are charcoal-seared when you order.
          </p>
        </article>

        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <span
            className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md"
            aria-hidden="true"
          >
            verified_user
          </span>
          <h2 className="font-headline text-headline-md">Strict Kitchen Hygiene</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Separate vegetarian and non-vegetarian prep stations, temperature-checked packaging, and tamper-evident seals.
          </p>
        </article>

        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <span
            className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md"
            aria-hidden="true"
          >
            two_wheeler
          </span>
          <h2 className="font-headline text-headline-md">Direct Delhi Delivery</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Dedicated home delivery across South, Central, West, and North Delhi zones with direct WhatsApp support.
          </p>
        </article>
      </section>
    </div>
  );
}
