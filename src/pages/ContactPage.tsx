import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useStore } from '../context/StoreContext';
import { OperationType, db, handleFirestoreError } from '../firebase';

const PHONE_REGEX = /^(\+91[-\s]?)?[6-9]\d{9}$/;

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function ContactPage() {
  const { kitchenSettings, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (cleanMessage.length < 5) {
      setErrorMsg('Please enter your inquiry or feedback.');
      return;
    }

    setSubmitting(true);
    const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'inquiries', id), {
        name: cleanName.slice(0, 120),
        phone: cleanPhone.slice(0, 24),
        message: cleanMessage.slice(0, 1000),
        status: 'New',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
      showToast('Inquiry received by Ruqaiya Kitchen');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-section-sm grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
      {/* Left: Contact Info & Inquiry Form */}
      <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
        <div>
          <p className="text-label-md text-light-primary dark:text-dark-primary">
            Delhi Cloud Kitchen Concierge
          </p>
          <h1 className="font-headline text-display-md-mobile md:text-display-md">
            Contact Us
          </h1>
        </div>

        <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              chat
            </span>
            <div>
              <p className="text-title-md">WhatsApp &amp; Phone Orders</p>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                +91 9667475104
              </p>
            </div>
          </div>
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              location_on
            </span>
            <div>
              <p className="text-title-md">Service Area</p>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Delhi Home Delivery Only (Cloud Kitchen — no dine-in)
              </p>
            </div>
          </div>
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              schedule
            </span>
            <div>
              <p className="text-title-md">Kitchen Hours</p>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Daily, {formatTime12h(kitchenSettings.openingTime)} –{' '}
                {formatTime12h(kitchenSettings.closingTime)} IST
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-md">Send a Message</h2>
          {errorMsg && <p className="text-body-sm text-dark-error">{errorMsg}</p>}
          {submitted && (
            <p className="text-body-sm text-success">
              Thank you! Your message has been sent to our Delhi concierge team.
            </p>
          )}
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            required
            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:outline-none"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 Mobile Number"
            required
            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md tabular-nums focus:border-champagne-gold focus:outline-none"
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Party order inquiry, delivery question, or feedback..."
            required
            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="py-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </section>

      {/* Right: FAQ */}
      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-lg">Frequently Asked Questions</h2>

        <details
          open
          className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
        >
          <summary className="text-title-md cursor-pointer text-light-on-surface dark:text-dark-on-surface">
            Where does Ruqaiya Kitchen deliver?
          </summary>
          <p className="mt-2 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            We are a Delhi-only cloud kitchen delivering to South, Central, West, and North Delhi zones configured in our checkout. We do not offer dine-in.
          </p>
        </details>

        <details className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <summary className="text-title-md cursor-pointer text-light-on-surface dark:text-dark-on-surface">
            How can I pay for my order?
          </summary>
          <p className="mt-2 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            You can pay securely online via Razorpay (UPI, credit/debit cards, netbanking) or choose Cash on Delivery (subject to restaurant approval).
          </p>
        </details>

        <details className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <summary className="text-title-md cursor-pointer text-light-on-surface dark:text-dark-on-surface">
            Can I order directly on WhatsApp?
          </summary>
          <p className="mt-2 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Yes. Message us at +91 9667475104 or click &ldquo;Send Order on WhatsApp&rdquo; at checkout to transmit your itemized cart directly to our kitchen desk.
          </p>
        </details>

        <details className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <summary className="text-title-md cursor-pointer text-light-on-surface dark:text-dark-on-surface">
            Are vegetarian and non-vegetarian dishes prepared separately?
          </summary>
          <p className="mt-2 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Yes, our kitchen maintains dedicated utensils and preparation areas for Pure Veg dishes such as Shahi Paneer, Dal Makhani, Veg Biryani, and Veg Hakka Noodles.
          </p>
        </details>
      </section>
    </div>
  );
}
