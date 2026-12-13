export function PoliciesPage() {
  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      <div>
        <p className="text-label-md text-light-primary dark:text-dark-primary">
          Legal &amp; Customer Protection
        </p>
        <h1 className="font-headline text-display-md-mobile md:text-display-md">
          Policies &amp; Terms
        </h1>
      </div>

      <section className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
          1. Privacy Policy
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Ruqaiya Kitchen collects only the name, Indian mobile number, and Delhi delivery address required to prepare and deliver your order. Online payments are processed securely by Razorpay; we never store card numbers, CVVs, or UPI PINs on our servers.
        </p>
      </section>

      <section className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
          2. Terms of Service
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          All menu prices are listed in Indian Rupees (INR ₹). Delivery is available exclusively within supported Delhi zones during kitchen operating hours. Cash on Delivery orders remain subject to restaurant verification before dispatch.
        </p>
      </section>

      <section className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
          3. Cancellation &amp; Refund Policy
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Orders may be cancelled before kitchen preparation begins by contacting +91 9667475104 on WhatsApp. Verified prepaid Razorpay orders cancelled prior to preparation, or orders with missing/damaged items, are refunded to the original payment method within 5–7 business days.
        </p>
      </section>
    </div>
  );
}
