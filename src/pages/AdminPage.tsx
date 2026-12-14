import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { MenuCategory, MenuItem, OrderStatus } from '../types';

type AdminTab = 'overview' | 'menu' | 'orders' | 'settings';

export function AdminPage() {
  const {
    navigate,
    orders,
    updateOrderStatus,
    menuItems,
    setMenuItems,
    kitchenSettings,
    updateKitchenSettings,
    inquiries,
    resolveInquiry,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishCategory, setNewDishCategory] = useState<MenuCategory>('Biryani');
  const [newDishPrice, setNewDishPrice] = useState('249');
  const [newDishDesc, setNewDishDesc] = useState('');
  const [newDishIsVeg, setNewDishIsVeg] = useState(false);

  // Settings form state
  const [openTime, setOpenTime] = useState(kitchenSettings.openingTime);
  const [closeTime, setCloseTime] = useState(kitchenSettings.closingTime);
  const [minOrder, setMinOrder] = useState(String(kitchenSettings.minOrderValue));
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    String(kitchenSettings.freeDeliveryThreshold)
  );
  const [southFee, setSouthFee] = useState(String(kitchenSettings.southDelhiFee));
  const [centralFee, setCentralFee] = useState(String(kitchenSettings.centralDelhiFee));
  const [westNorthFee, setWestNorthFee] = useState(String(kitchenSettings.westNorthDelhiFee));

  // Metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalOrdersCount = orders.length;

  const topDishName = React.useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      o.items.forEach((it) => {
        counts[it.name] = (counts[it.name] || 0) + it.qty;
      });
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted.length > 0 ? sorted[0][0] : 'Chicken Biryani';
  }, [orders]);

  const activeDelhiZonesCount = React.useMemo(() => {
    const zones = new Set(orders.map((o) => o.deliveryZone));
    return zones.size > 0 ? zones.size : 3;
  }, [orders]);

  const handlePriceChange = (dishId: string, newPriceStr: string) => {
    const val = parseInt(newPriceStr, 10);
    if (isNaN(val) || val < 0) return;
    setMenuItems((prev) =>
      prev.map((item) => (item.id === dishId ? { ...item, price: val } : item))
    );
  };

  const handleAvailabilityToggle = (dishId: string) => {
    setMenuItems((prev) =>
      prev.map((item) => {
        if (item.id === dishId) {
          const nextVal = !item.available;
          showToast(`${item.name} is now ${nextVal ? 'Available' : 'Sold Out'}`);
          return { ...item, available: nextVal };
        }
        return item;
      })
    );
  };

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) {
      showToast('Please enter a dish name');
      return;
    }
    const priceNum = parseInt(newDishPrice, 10) || 199;
    const newDish: MenuItem = {
      id: `dish_${Date.now()}`,
      name: newDishName.trim(),
      cat: newDishCategory,
      price: priceNum,
      desc: newDishDesc.trim() || 'Freshly prepared specialty by Ruqaiya Kitchen chefs.',
      img:
        newDishCategory === 'Biryani'
          ? 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&auto=format&fit=crop&q=80',
      veg: newDishIsVeg,
      available: true,
      sortOrder: menuItems.length + 1,
    };

    setMenuItems((prev) => [newDish, ...prev]);
    showToast(`Added "${newDish.name}" to menu`);
    setNewDishName('');
    setNewDishDesc('');
    setShowAddDishModal(false);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateKitchenSettings({
      ...kitchenSettings,
      openingTime: openTime,
      closingTime: closeTime,
      minOrderValue: parseInt(minOrder, 10) || 199,
      freeDeliveryThreshold: parseInt(freeDeliveryThreshold, 10) || 799,
      southDelhiFee: parseInt(southFee, 10) || 40,
      centralDelhiFee: parseInt(centralFee, 10) || 50,
      westNorthDelhiFee: parseInt(westNorthFee, 10) || 60,
    });
    showToast('Kitchen hours & delivery settings updated');
  };

  return (
    <div className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased min-h-screen flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-headline text-title-lg text-light-primary dark:text-dark-primary">
                Ruqaiya Kitchen
              </span>
              <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Admin Console
              </p>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" title="Kitchen Online" />
          </div>

          <nav className="flex lg:flex-col gap-gutter-xs overflow-x-auto pb-2 lg:pb-0" aria-label="Admin tabs">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md text-label-lg text-left whitespace-nowrap cursor-pointer transition ${
                activeTab === 'overview'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                dashboard
              </span>
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md text-label-lg text-left whitespace-nowrap cursor-pointer transition ${
                activeTab === 'menu'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                restaurant_menu
              </span>
              Menu &amp; Prices
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md text-label-lg text-left whitespace-nowrap cursor-pointer transition ${
                activeTab === 'orders'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                receipt_long
              </span>
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md text-label-lg text-left whitespace-nowrap cursor-pointer transition ${
                activeTab === 'settings'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                local_shipping
              </span>
              Delivery &amp; Hours
            </button>
          </nav>
        </div>

        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-gutter-sm text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          Back to Storefront
        </button>
      </aside>

      {/* Main Admin Content */}
      <main className="flex-1 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl overflow-y-auto">
        {/* Security Notice */}
        <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold px-gutter-md py-3 flex flex-wrap items-center justify-between gap-gutter-sm shadow-xs">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              shield_lock
            </span>
            <span className="text-body-sm">
              Protected Admin View — Kitchen operations &amp; Delhi dispatch console.
            </span>
          </div>
          <span className="text-label-sm font-mono text-light-primary dark:text-dark-primary font-semibold">
            DELHI CLOUD KITCHEN
          </span>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <section className="flex flex-col gap-gutter-lg">
            <h1 className="font-headline text-headline-lg">Kitchen Performance</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Revenue
                </p>
                <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums mt-1">
                  ₹{totalRevenue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Orders
                </p>
                <p className="font-headline text-headline-lg tabular-nums mt-1">
                  {totalOrdersCount}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Top Dish
                </p>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1 truncate">
                  {topDishName}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Delhi Zones
                </p>
                <p className="font-headline text-headline-lg tabular-nums mt-1">
                  {activeDelhiZonesCount}
                </p>
              </div>
            </div>

            {/* Inquiries Section */}
            <div className="mt-4 flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md">Customer Inquiries &amp; Catering</h2>
                <span className="text-label-sm font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {inquiries.length} received
                </span>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No pending inquiries.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="p-gutter-md">Customer</th>
                        <th className="p-gutter-md">Phone</th>
                        <th className="p-gutter-md">Message</th>
                        <th className="p-gutter-md">Date</th>
                        <th className="p-gutter-md">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                      {inquiries.map((inq) => (
                        <tr key={inq.id}>
                          <td className="p-gutter-md font-semibold">{inq.name}</td>
                          <td className="p-gutter-md font-mono text-light-primary dark:text-dark-primary">
                            <a href={`tel:${inq.phone}`} className="hover:underline">
                              {inq.phone}
                            </a>
                          </td>
                          <td className="p-gutter-md max-w-xs">{inq.message}</td>
                          <td className="p-gutter-md text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {new Date(inq.createdAt).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="p-gutter-md">
                            <button
                              type="button"
                              onClick={() => {
                                resolveInquiry(inq.id);
                                showToast(`Inquiry marked as ${inq.status === 'New' ? 'Resolved' : 'New'}`);
                              }}
                              className={`px-3 py-1 rounded-sm text-label-sm font-medium cursor-pointer transition ${
                                inq.status === 'Resolved'
                                  ? 'bg-success/20 text-success border border-success/40'
                                  : 'bg-warning/20 text-warning border border-warning/40'
                              }`}
                            >
                              {inq.status}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 2: Menu & Prices */}
        {activeTab === 'menu' && (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-lg">Menu, Prices &amp; Availability</h2>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Update dish pricing in real time or toggle out-of-stock items.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDishModal(true)}
                className="px-gutter-md py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg font-semibold hover:opacity-90 transition cursor-pointer"
              >
                + Add New Dish
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="p-gutter-md">Dish</th>
                    <th className="p-gutter-md">Category</th>
                    <th className="p-gutter-md">Type</th>
                    <th className="p-gutter-md">Price (₹)</th>
                    <th className="p-gutter-md">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                  {menuItems.map((item) => (
                    <tr key={item.id} className="hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors">
                      <td className="p-gutter-md font-medium">
                        <div className="flex items-center gap-2">
                          <span>{item.name}</span>
                        </div>
                      </td>
                      <td className="p-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.cat}
                      </td>
                      <td className="p-gutter-md">
                        <span
                          className={`inline-flex items-center gap-1 text-label-sm font-semibold ${
                            item.veg ? 'text-veg' : 'text-non-veg'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.veg ? 'bg-veg' : 'bg-non-veg'
                            }`}
                          />
                          {item.veg ? 'Veg' : 'Non-Veg'}
                        </span>
                      </td>
                      <td className="p-gutter-md">
                        <div className="flex items-center gap-1">
                          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            ₹
                          </span>
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) => handlePriceChange(item.id, e.target.value)}
                            className="w-24 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-1 tabular-nums focus:border-champagne-gold focus:outline-none"
                          />
                        </div>
                      </td>
                      <td className="p-gutter-md">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.available}
                            onChange={() => handleAvailabilityToggle(item.id)}
                            className="w-4 h-4 rounded-sm text-champagne-gold accent-champagne-gold cursor-pointer"
                          />
                          <span
                            className={`text-label-sm ${
                              item.available
                                ? 'text-success font-semibold'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {item.available ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 3: Orders */}
        {activeTab === 'orders' && (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-lg">Live Delhi Orders</h2>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Update preparation status to notify customer order tracking.
                </p>
              </div>
              <span className="text-label-md font-mono text-light-primary dark:text-dark-primary">
                {orders.length} Active
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="p-gutter-md">Order ID</th>
                    <th className="p-gutter-md">Customer &amp; Zone</th>
                    <th className="p-gutter-md">Items Ordered</th>
                    <th className="p-gutter-md">Payment</th>
                    <th className="p-gutter-md">Total</th>
                    <th className="p-gutter-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                  {orders.map((ord) => (
                    <tr key={ord.orderCode} className="hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors">
                      <td className="p-gutter-md font-mono text-light-primary dark:text-dark-primary font-semibold whitespace-nowrap">
                        {ord.orderCode}
                      </td>
                      <td className="p-gutter-md">
                        <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {ord.customerName}
                        </div>
                        <div className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {ord.deliveryZone} • {ord.customerPhone}
                        </div>
                        <div className="text-body-xs text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80 truncate max-w-xs">
                          {ord.deliveryAddress}
                        </div>
                      </td>
                      <td className="p-gutter-md text-body-sm">
                        <ul className="list-disc list-inside space-y-0.5">
                          {ord.items.map((it, idx) => (
                            <li key={idx} className="truncate max-w-[200px]">
                              {it.qty}x {it.name}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="p-gutter-md whitespace-nowrap">
                        <div className="text-body-sm font-medium">
                          {ord.paymentMethod === 'razorpay' ? 'Razorpay UPI' : 'Cash on Delivery'}
                        </div>
                        <span
                          className={`text-label-sm inline-block px-1.5 py-0.5 rounded-xs mt-0.5 ${
                            ord.paymentStatus === 'Verified' || ord.paymentStatus === 'COD Approved'
                              ? 'bg-success/20 text-success'
                              : 'bg-warning/20 text-warning'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="p-gutter-md font-bold tabular-nums text-light-primary dark:text-dark-primary whitespace-nowrap">
                        ₹{ord.total}
                      </td>
                      <td className="p-gutter-md whitespace-nowrap">
                        <select
                          value={ord.status}
                          onChange={(e) => {
                            const newStatus = e.target.value as OrderStatus;
                            updateOrderStatus(ord.orderCode, newStatus);
                            showToast(`Order ${ord.orderCode} updated to ${newStatus}`);
                          }}
                          className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 text-body-sm font-medium focus:border-champagne-gold focus:outline-none cursor-pointer"
                        >
                          <option value="Pending Approval">Pending Approval</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Preparing">Preparing</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 4: Delivery & Hours */}
        {activeTab === 'settings' && (
          <section className="flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-lg">
              Delhi Delivery Zones &amp; Opening Hours
            </h2>
            <form onSubmit={handleSaveSettings} className="flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md shadow-xs">
                  <h3 className="text-title-lg font-headline">Kitchen Operating Hours</h3>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">Opening Time (24h)</span>
                    <input
                      type="time"
                      value={openTime}
                      onChange={(e) => setOpenTime(e.target.value)}
                      className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">Closing Time (24h)</span>
                    <input
                      type="time"
                      value={closeTime}
                      onChange={(e) => setCloseTime(e.target.value)}
                      className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                    />
                  </label>
                </div>

                <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md shadow-xs">
                  <h3 className="text-title-lg font-headline">Order Thresholds</h3>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">Minimum Order Value (₹)</span>
                    <input
                      type="number"
                      value={minOrder}
                      onChange={(e) => setMinOrder(e.target.value)}
                      className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">Free Delivery Threshold (₹)</span>
                    <input
                      type="number"
                      value={freeDeliveryThreshold}
                      onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                      className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums text-body-md"
                    />
                  </label>
                </div>

                <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md md:col-span-2 shadow-xs">
                  <h3 className="text-title-lg font-headline">Delivery Fees by Delhi Zone</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-md">South Delhi (₹)</span>
                      <input
                        type="number"
                        value={southFee}
                        onChange={(e) => setSouthFee(e.target.value)}
                        className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-label-md">Central Delhi (₹)</span>
                      <input
                        type="number"
                        value={centralFee}
                        onChange={(e) => setCentralFee(e.target.value)}
                        className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-label-md">West &amp; North Delhi (₹)</span>
                      <input
                        type="number"
                        value={westNorthFee}
                        onChange={(e) => setWestNorthFee(e.target.value)}
                        className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="px-gutter-xl py-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-label-lg hover:opacity-90 transition cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </section>
        )}
      </main>

      {/* Add New Dish Modal */}
      {showAddDishModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-gutter-md">
          <div className="bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold rounded-xl max-w-lg w-full p-gutter-xl flex flex-col gap-gutter-md shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md">Add New Menu Dish</h3>
              <button
                type="button"
                onClick={() => setShowAddDishModal(false)}
                className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleAddDish} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="text-label-md">Dish Name *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kakori Kebab Platter"
                  value={newDishName}
                  onChange={(e) => setNewDishName(e.target.value)}
                  className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Category</span>
                  <select
                    value={newDishCategory}
                    onChange={(e) => setNewDishCategory(e.target.value as MenuCategory)}
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  >
                    <option value="Biryani">Biryani</option>
                    <option value="Curries">Curries</option>
                    <option value="Kebabs">Kebabs</option>
                    <option value="Chinese">Chinese</option>
                    <option value="Breads">Breads</option>
                    <option value="Desserts">Desserts</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Price (₹)</span>
                  <input
                    type="number"
                    min="1"
                    value={newDishPrice}
                    onChange={(e) => setNewDishPrice(e.target.value)}
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums text-body-md"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-label-md">Short Description</span>
                <textarea
                  rows={2}
                  placeholder="Aromatic ingredients, slow simmered in desi ghee..."
                  value={newDishDesc}
                  onChange={(e) => setNewDishDesc(e.target.value)}
                  className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md resize-none"
                />
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newDishIsVeg}
                  onChange={(e) => setNewDishIsVeg(e.target.checked)}
                  className="w-4 h-4 rounded-sm text-veg accent-veg cursor-pointer"
                />
                <span className="text-label-md">Pure Vegetarian Dish</span>
              </label>

              <div className="flex justify-end gap-gutter-sm mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDishModal(false)}
                  className="px-gutter-md py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-label-md cursor-pointer hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-semibold cursor-pointer hover:opacity-90"
                >
                  Add Dish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
