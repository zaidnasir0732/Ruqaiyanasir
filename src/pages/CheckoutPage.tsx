import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { useStore } from '../context/StoreContext';
import { ORDER_PHONE_WHATSAPP } from '../data/seedMenu';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import {
  DeliveryZone,
  OrderStatus,
  OrderTrackingRecord,
  PaymentMethod,
} from '../types';

const PHONE_REGEX = /^(\+91[-\s]?)?[6-9]\d{9}$/;

function getStepIndex(status?: OrderStatus): number {
  switch (status) {
    case 'Confirmed':
      return 1;
    case 'Preparing':
      return 2;
    case 'Out for Delivery':
    case 'Delivered':
      return 3;
    default:
      return 0;
  }
}

export function CheckoutPage() {
  const {
    cart,
    updateCartQty,
    clearCart,
    kitchenSettings,
    navigate,
    lastTrackingCode,
    setLastTrackingCode,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('South Delhi');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMessage, setPromoMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [trackingLookupInput, setTrackingLookupInput] = useState(lastTrackingCode || '');
  const [activeTrackingCode, setActiveTrackingCode] = useState(lastTrackingCode || '');
  const [trackedOrder, setTrackedOrder] = useState<OrderTrackingRecord | null>(null);
  const [trackingError, setTrackingError] = useState('');

  const trackingRef = useRef<HTMLElement | null>(null);

  const zones: { zone: DeliveryZone; label: string; fee: number }[] = useMemo(
    () => [
      {
        zone: 'South Delhi',
        label: `South Delhi (Greater Kailash, Saket, Hauz Khas) — ₹${kitchenSettings.southDelhiFee}`,
        fee: kitchenSettings.southDelhiFee,
      },
      {
        zone: 'Central Delhi',
        label: `Central Delhi (Connaught Place, Khan Market, Karol Bagh) — ₹${kitchenSettings.centralDelhiFee}`,
        fee: kitchenSettings.centralDelhiFee,
      },
      {
        zone: 'West & North Delhi',
        label: `West & North Delhi (Rajouri Garden, Pitampura, Civil Lines) — ₹${kitchenSettings.westNorthDelhiFee}`,
        fee: kitchenSettings.westNorthDelhiFee,
      },
    ],
    [kitchenSettings]
  );

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const selectedZoneFee = zones.find((z) => z.zone === deliveryZone)?.fee ?? 40;
  const deliveryFee =
    subtotal === 0 || subtotal >= kitchenSettings.freeDeliveryThreshold ? 0 : selectedZoneFee;
  const discount =
    appliedPromo === 'ROYAL10' && subtotal >= 599 ? Math.round(subtotal * 0.1) : 0;
  const finalTotal = Math.max(0, subtotal + deliveryFee - discount);

  const waOrderUrl = useMemo(() => {
    const itemsText =
      cart.length > 0
        ? cart.map((i) => `${i.qty}x ${i.name} (₹${i.price * i.qty})`).join(', ')
        : 'Menu inquiry';
    const msg = `Hello Ruqaiya Kitchen, I would like to order: ${itemsText}. Zone: ${deliveryZone}. Total: ₹${finalTotal}`;
    return `https://wa.me/${ORDER_PHONE_WHATSAPP}?text=${encodeURIComponent(msg)}`;
  }, [cart, deliveryZone, finalTotal]);

  useEffect(() => {
    if (!activeTrackingCode) {
      setTrackedOrder(null);
      return;
    }
    const cleanCode = activeTrackingCode.trim().toUpperCase();
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanCode)) return;

    const trackingDocRef = doc(db, 'orderTracking', cleanCode);
    const unsubscribe = onSnapshot(
      trackingDocRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setTrackedOrder({
            orderId: String(d.orderId),
            orderCode: String(d.orderCode),
            deliveryZone: d.deliveryZone as DeliveryZone,
            itemCount: Number(d.itemCount),
            total: Number(d.total),
            paymentMethod: d.paymentMethod as PaymentMethod,
            paymentStatus: d.paymentStatus,
            status: d.status as OrderStatus,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          });
          setTrackingError('');
        } else {
          setTrackedOrder(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `orderTracking/${cleanCode}`);
      }
    );
    return unsubscribe;
  }, [activeTrackingCode]);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoMessage('');
      return;
    }
    if (code === 'ROYAL10') {
      if (subtotal < 599) {
        setAppliedPromo('');
        setPromoMessage('ROYAL10 applies to orders above ₹599.');
      } else {
        setAppliedPromo('ROYAL10');
        setPromoMessage('ROYAL10 applied: 10% off your order.');
      }
    } else {
      setAppliedPromo('');
      setPromoMessage('Invalid promo code. Try ROYAL10 on orders above ₹599.');
    }
  };

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackingLookupInput.trim().toUpperCase();
    if (!clean || !/^[a-zA-Z0-9_-]+$/.test(clean)) {
      setTrackingError('Enter a valid order code such as RK-DEL-8492.');
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'orderTracking', clean));
      if (!snap.exists()) {
        setTrackingError(`No live order found for code ${clean}.`);
        return;
      }
      setTrackingError('');
      setActiveTrackingCode(clean);
      setLastTrackingCode(clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `orderTracking/${clean}`);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (cart.length === 0) {
      setFormError('Your order bag is empty. Please add dishes from the menu.');
      return;
    }
    if (subtotal < kitchenSettings.minOrderValue) {
      setFormError(
        `Minimum order value is ₹${kitchenSettings.minOrderValue}. Add ₹${
          kitchenSettings.minOrderValue - subtotal
        } more to checkout.`
      );
      return;
    }
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddr = deliveryAddress.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setFormError('Please enter a valid 10-digit Indian mobile number (e.g. +91 98110 12345).');
      return;
    }
    if (cleanAddr.length < 5) {
      setFormError('Please provide your complete Delhi delivery address.');
      return;
    }

    setSubmitting(true);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `RK-DEL-${randomDigits}`;
    const itemCount = cart.reduce((s, i) => s + i.qty, 0);

    const initialStatus: OrderStatus =
      paymentMethod === 'cod' ? 'Pending Approval' : 'Order Created';
    const initialPaymentStatus =
      paymentMethod === 'cod' ? 'COD Pending Approval' : 'Pending Verification';

    const orderPayload: Record<string, unknown> = {
      orderCode,
      userId: auth.currentUser?.uid || '',
      customerName: cleanName.slice(0, 120),
      customerPhone: cleanPhone.slice(0, 24),
      deliveryZone,
      deliveryAddress: cleanAddr.slice(0, 500),
      items: cart.slice(0, 30).map((item) => ({
        name: item.name.slice(0, 100),
        price: item.price,
        qty: item.qty,
        ...(item.portion ? { portion: item.portion } : {}),
        ...(item.spice ? { spice: item.spice } : {}),
      })),
      subtotal,
      deliveryFee,
      discount,
      total: finalTotal,
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      status: initialStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (landmark.trim()) orderPayload.landmark = landmark.trim().slice(0, 200);
    if (notes.trim()) orderPayload.notes = notes.trim().slice(0, 300);
    if (appliedPromo) orderPayload.promoCode = appliedPromo;

    const trackingPayload = {
      orderId,
      orderCode,
      deliveryZone,
      itemCount,
      total: finalTotal,
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      status: initialStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), orderPayload);
      batch.set(doc(db, 'orderTracking', orderCode), trackingPayload);
      await batch.commit();

      setActiveTrackingCode(orderCode);
      setTrackingLookupInput(orderCode);
      setLastTrackingCode(orderCode);
      clearCart();
      showToast(`Order ${orderCode} placed`);
      trackingRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const activeStep = getStepIndex(trackedOrder?.status);
  const trackingSteps = [
    { step: 'Step 1', title: 'Order Created', desc: 'Stored in database & verified' },
    { step: 'Step 2', title: 'Kitchen Accepted', desc: 'Confirmed by Ruqaiya Kitchen' },
    { step: 'Step 3', title: 'Preparing', desc: 'Freshly cooked & sealed' },
    { step: 'Step 4', title: 'Out for Delivery', desc: 'Dispatched to your Delhi address' },
  ];

  const displayStatusBadge = trackedOrder
    ? `${trackedOrder.status} (${trackedOrder.paymentStatus})`
    : 'Awaiting Order Submission';

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-section-sm flex flex-col gap-section-sm">
      {/* Checkout Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Delivery Address & Payment */}
        <form
          onSubmit={handleSubmitOrder}
          className="lg:col-span-7 flex flex-col gap-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl"
        >
          <div>
            <p className="text-label-md text-light-primary dark:text-dark-primary">
              Delhi Home Delivery Only
            </p>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Delivery &amp; Payment Details
            </h1>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-md bg-dark-error-container/30 border border-dark-error px-gutter-md py-3 text-body-sm text-dark-error"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
                Customer Name *
              </span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Zainab Khan"
                className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
                Indian Mobile Number *
              </span>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98110 12345"
                className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md tabular-nums focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
              Delhi Delivery Zone *
            </span>
            <select
              value={deliveryZone}
              onChange={(e) => setDeliveryZone(e.target.value as DeliveryZone)}
              className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
            >
              {zones.map((z) => (
                <option key={z.zone} value={z.zone}>
                  {z.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
              Full Delivery Address (Delhi) *
            </span>
            <textarea
              required
              rows={2}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="House / Flat No., Building, Block, Locality, New Delhi - PIN"
              className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
                Nearest Landmark
              </span>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Near M Block Market Gate 2"
                className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
                Kitchen / Delivery Instructions
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Less oil, ring bell once"
                className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold focus:outline-none"
              />
            </label>
          </div>

          {/* Payment Method */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
            <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
              Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label
                className={`flex items-center gap-gutter-sm p-gutter-md rounded-md cursor-pointer border ${
                  paymentMethod === 'razorpay'
                    ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  name="pay_method"
                  value="razorpay"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="text-champagne-gold focus:ring-champagne-gold"
                />
                <div>
                  <p className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Razorpay (UPI / Cards / Netbanking)
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Verified digital checkout; no card details stored.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-center gap-gutter-sm p-gutter-md rounded-md cursor-pointer border ${
                  paymentMethod === 'cod'
                    ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  name="pay_method"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="text-champagne-gold focus:ring-champagne-gold"
                />
                <div>
                  <p className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Cash on Delivery
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Subject to restaurant approval on order receipt.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="flex-1 py-3.5 px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 transition duration-state-change disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              {submitting ? 'Submitting Order...' : 'Submit Order Request'}
            </button>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 px-gutter-lg rounded-md border border-champagne-gold text-light-primary dark:text-dark-primary text-label-lg hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition duration-state-change whitespace-nowrap text-center"
            >
              Send Order on WhatsApp
            </a>
          </div>
        </form>

        {/* Right: Cart Summary */}
        <aside className="lg:col-span-5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Order Bag
          </h2>

          <div className="flex flex-col gap-gutter-sm">
            {cart.length === 0 ? (
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Your cart is empty.{' '}
                <button
                  type="button"
                  onClick={() => navigate('menu')}
                  className="text-light-primary dark:text-dark-primary underline cursor-pointer"
                >
                  Browse menu
                </button>
              </p>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.id}-${item.spice || ''}-${idx}`}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <div className="min-w-0">
                    <p className="text-title-md truncate">{item.name}</p>
                    {item.spice && (
                      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Spice: {item.spice}
                      </p>
                    )}
                    <p className="text-body-sm text-light-primary dark:text-dark-primary tabular-nums">
                      ₹{item.price} each
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} quantity`}
                      onClick={() => updateCartQty(idx, -1)}
                      className="w-7 h-7 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-label-lg tabular-nums w-5 text-center">{item.qty}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name} quantity`}
                      onClick={() => updateCartQty(idx, 1)}
                      className="w-7 h-7 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Promo Code */}
          <div className="flex flex-col gap-1.5 pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (try ROYAL10)"
                className="flex-1 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 text-body-sm focus:border-champagne-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-gutter-md py-2 rounded-DEFAULT border border-light-outline dark:border-dark-outline text-label-md hover:border-champagne-gold cursor-pointer"
              >
                Apply
              </button>
            </div>
            {promoMessage && (
              <p className="text-body-sm text-light-primary dark:text-dark-primary">
                {promoMessage}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant text-body-md">
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Subtotal
              </span>
              <span className="tabular-nums">₹{subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Delhi Delivery Charge
              </span>
              <span className="tabular-nums">
                {deliveryFee === 0 && subtotal > 0 ? 'Free' : `₹${deliveryFee}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Discount
              </span>
              <span className="text-light-primary dark:text-dark-primary tabular-nums">
                -₹{discount}
              </span>
            </div>
            <div className="flex justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant text-title-lg">
              <span>Final Total</span>
              <span className="text-light-primary dark:text-dark-primary tabular-nums">
                ₹{finalTotal}
              </span>
            </div>
            {subtotal > 0 && subtotal < kitchenSettings.minOrderValue && (
              <p className="text-body-sm text-dark-error pt-1">
                Minimum order value is ₹{kitchenSettings.minOrderValue}.
              </p>
            )}
          </div>
        </aside>
      </section>

      {/* Order Status & Live Tracking */}
      <section
        id="tracking"
        ref={trackingRef}
        className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
          <div>
            <p className="text-label-md text-light-primary dark:text-dark-primary">
              Live Order Tracking
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Order{' '}
              <span className="font-mono text-light-primary dark:text-dark-primary">
                {trackedOrder?.orderCode || activeTrackingCode || 'RK-DEL-8492'}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <form onSubmit={handleLookupOrder} className="flex items-center gap-2">
              <input
                type="text"
                value={trackingLookupInput}
                onChange={(e) => setTrackingLookupInput(e.target.value)}
                placeholder="Track code (e.g. RK-DEL-1234)"
                className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 text-body-sm font-mono focus:border-champagne-gold focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-DEFAULT border border-light-outline dark:border-dark-outline text-label-md hover:border-champagne-gold cursor-pointer"
              >
                Track
              </button>
            </form>

            <span
              className={`px-gutter-md py-1.5 rounded-full text-label-md whitespace-nowrap ${
                trackedOrder?.status === 'Delivered' || trackedOrder?.status === 'Confirmed'
                  ? 'bg-success text-on-success'
                  : 'bg-warning text-on-warning'
              }`}
            >
              {displayStatusBadge}
            </span>
          </div>
        </div>

        {trackingError && (
          <p className="text-body-sm text-dark-error">{trackingError}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
          {trackingSteps.map((s, idx) => {
            const reached = trackedOrder ? idx <= activeStep : idx === 0;
            return (
              <div
                key={s.step}
                className={`p-gutter-md rounded-md border ${
                  reached
                    ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-champagne-gold'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <p
                  className={`text-label-sm ${
                    reached
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {s.step}
                </p>
                <p className="text-title-md">{s.title}</p>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>

        {trackedOrder && (
          <div className="flex flex-wrap items-center gap-6 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span>
              Zone: <strong className="text-dark-on-surface">{trackedOrder.deliveryZone}</strong>
            </span>
            <span>
              Items: <strong className="tabular-nums text-dark-on-surface">{trackedOrder.itemCount}</strong>
            </span>
            <span>
              Total: <strong className="tabular-nums text-dark-primary">₹{trackedOrder.total}</strong>
            </span>
            <span>
              Method:{' '}
              <strong className="text-dark-on-surface">
                {trackedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay / UPI'}
              </strong>
            </span>
          </div>
        )}

        <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Note: Orders are persisted directly in Ruqaiya Kitchen&apos;s order system and marked Confirmed once verified for digital payment or approved by the kitchen for Cash on Delivery.
        </p>
      </section>
    </div>
  );
}
