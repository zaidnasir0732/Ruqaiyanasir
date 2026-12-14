import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ORDER_PHONE_WHATSAPP } from '../data/seedMenu';
import { OrderRecord } from '../types';

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function OrderHistoryModal() {
  const {
    orderHistoryOpen,
    setOrderHistoryOpen,
    orders,
    reorderOrder,
    navigate,
    setLastTrackingCode,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'delivered'>('all');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Filter by status
      if (statusFilter === 'active') {
        if (o.status === 'Delivered' || o.status === 'Cancelled') return false;
      } else if (statusFilter === 'delivered') {
        if (o.status !== 'Delivered') return false;
      }

      // Filter by search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const codeMatch = o.orderCode.toLowerCase().includes(q);
      const zoneMatch = o.deliveryZone.toLowerCase().includes(q);
      const itemsMatch = o.items.some((it) => it.name.toLowerCase().includes(q));
      const customerMatch = o.customerName.toLowerCase().includes(q);
      return codeMatch || zoneMatch || itemsMatch || customerMatch;
    });
  }, [orders, statusFilter, searchQuery]);

  if (!orderHistoryOpen) return null;

  const handleTrackOrder = (orderCode: string) => {
    setLastTrackingCode(orderCode);
    setOrderHistoryOpen(false);
    navigate('checkout');
    setTimeout(() => {
      const el = document.getElementById('tracking');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const getWaUrl = (order: OrderRecord) => {
    const summary = order.items.map((i) => `${i.qty}x ${i.name}`).join(', ');
    const msg = `Hello Ruqaiya Kitchen, regarding my past order ${order.orderCode} (${summary} — Total: ₹${order.total}).`;
    return `https://wa.me/${ORDER_PHONE_WHATSAPP}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-history-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={() => setOrderHistoryOpen(false)}
    >
      <div
        className="bg-light-surface-container dark:bg-dark-surface-container max-w-3xl w-full max-h-[92vh] flex flex-col rounded-xl border border-champagne-gold shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-gutter-md sm:p-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md bg-light-surface-container-high dark:bg-dark-surface-container-high">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full border border-champagne-gold flex items-center justify-center bg-champagne-gold/10 text-light-primary dark:text-dark-primary shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                receipt_long
              </span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="order-history-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Past Orders &amp; Re-Order
                </h2>
                <span className="text-label-sm font-mono px-2 py-0.5 rounded-full bg-champagne-gold/20 text-light-primary dark:text-dark-primary border border-champagne-gold/40">
                  {orders.length} recorded
                </span>
              </div>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Re-order your favorite royal dastarkhwan in 1 click or track ongoing deliveries.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Order History"
            onClick={() => setOrderHistoryOpen(false)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition shrink-0"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Filters & Search */}
        <div className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
          <div className="relative flex-1 min-w-[200px]">
            <span
              className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-sm pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by dish name, order code, or zone..."
              className="w-full rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant pl-9 pr-3 py-1.5 text-body-sm focus:border-champagne-gold focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-sm text-label-sm cursor-pointer transition ${
                statusFilter === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              All ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-sm text-label-sm cursor-pointer transition ${
                statusFilter === 'active'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('delivered')}
              className={`px-3 py-1.5 rounded-sm text-label-sm cursor-pointer transition ${
                statusFilter === 'delivered'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Delivered
            </button>
          </div>
        </div>

        {/* Order Cards List */}
        <div className="flex-1 overflow-y-auto p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
          {filteredOrders.length === 0 ? (
            <div className="py-12 px-4 text-center flex flex-col items-center justify-center gap-gutter-sm">
              <span className="w-14 h-14 rounded-full border border-champagne-gold/50 flex items-center justify-center bg-champagne-gold/5 text-champagne-gold">
                <span className="material-symbols-outlined text-headline-lg">receipt</span>
              </span>
              <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {orders.length === 0 ? 'No Past Orders Yet' : 'No Matching Orders'}
              </p>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                {orders.length === 0
                  ? 'Your placed orders will appear here automatically so you can repeat your favorite orders with a single tap.'
                  : 'Try searching with a different keyword or reset the status filter.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOrderHistoryOpen(false);
                  navigate('menu');
                }}
                className="mt-2 px-gutter-lg py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-semibold cursor-pointer hover:opacity-90"
              >
                Browse Royal Menu
              </button>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const isDelivered = order.status === 'Delivered';
              const isCancelled = order.status === 'Cancelled';
              const isActive = !isDelivered && !isCancelled;

              return (
                <div
                  key={order.orderCode}
                  className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md hover:border-champagne-gold/70 transition shadow-xs"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-title-md font-bold text-light-primary dark:text-dark-primary">
                        {order.orderCode}
                      </span>
                      <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        • {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-label-xs font-semibold uppercase tracking-wider ${
                          isDelivered
                            ? 'bg-success/20 text-success border border-success/40'
                            : isCancelled
                            ? 'bg-light-error/20 text-light-error border border-light-error/40'
                            : 'bg-warning/20 text-warning border border-warning/40'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        ({order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay Verified'})
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="flex flex-col gap-1.5">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between text-body-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                            {item.qty}x
                          </span>
                          <span className="text-light-on-surface dark:text-dark-on-surface font-medium">
                            {item.name}
                          </span>
                          {item.portion && (
                            <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              ({item.portion})
                            </span>
                          )}
                          {item.spice && (
                            <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              • {item.spice}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          ₹{item.price * item.qty}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Location & Price Breakdown */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <div className="flex items-center gap-1.5 truncate max-w-sm">
                      <span className="material-symbols-outlined text-sm shrink-0" aria-hidden="true">
                        location_on
                      </span>
                      <span className="truncate">
                        {order.deliveryZone} — {order.deliveryAddress}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {order.discount > 0 && (
                        <span className="text-success font-medium">
                          Saved ₹{order.discount} (ROYAL10)
                        </span>
                      )}
                      <span className="text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        Total Paid:{' '}
                        <span className="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                          ₹{order.total}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    {/* Track Dispatch (If active) */}
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => handleTrackOrder(order.orderCode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline dark:border-dark-outline text-label-sm hover:border-champagne-gold text-light-on-surface dark:text-dark-on-surface cursor-pointer transition"
                      >
                        <span className="material-symbols-outlined text-title-sm text-champagne-gold" aria-hidden="true">
                          local_shipping
                        </span>
                        Track Dispatch
                      </button>
                    )}

                    {/* WhatsApp Inquiry */}
                    <a
                      href={getWaUrl(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline dark:border-dark-outline text-label-sm hover:border-champagne-gold text-light-on-surface dark:text-dark-on-surface transition"
                      title="Contact kitchen concierge via WhatsApp"
                    >
                      <span className="material-symbols-outlined text-title-sm text-success" aria-hidden="true">
                        chat
                      </span>
                      WhatsApp Concierge
                    </a>

                    {/* One-Click Re-Order (Direct to Bag) */}
                    <button
                      type="button"
                      onClick={() => reorderOrder(order, false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-light-primary/15 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary border border-champagne-gold/60 text-label-sm font-semibold hover:bg-champagne-gold/25 cursor-pointer transition"
                      title="Load this entire order into your bag in 1 click"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        replay
                      </span>
                      Re-order (1-Click)
                    </button>

                    {/* One-Click Re-Order & Instant Checkout */}
                    <button
                      type="button"
                      onClick={() => reorderOrder(order, true)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm font-semibold hover:opacity-90 cursor-pointer transition shadow-xs"
                      title="Re-order all items and proceed immediately to checkout"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        bolt
                      </span>
                      Re-order &amp; Checkout
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info note */}
        <div className="p-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-high dark:bg-dark-surface-container-high flex flex-wrap items-center justify-between gap-gutter-sm text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm text-champagne-gold">verified</span>
            <span>All orders are prepared fresh to order in our Delhi cloud kitchen dastarkhwan.</span>
          </div>
          <button
            type="button"
            onClick={() => setOrderHistoryOpen(false)}
            className="text-label-sm font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
