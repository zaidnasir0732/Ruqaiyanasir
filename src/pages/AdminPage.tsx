import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { useStore } from '../context/StoreContext';
import { IMG_BIRYANI, SEED_MENU_ITEMS } from '../data/seedMenu';
import { ADMIN_EMAIL, OperationType, db, handleFirestoreError } from '../firebase';
import {
  DeliveryZone,
  InquiryRecord,
  KitchenSettings,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types';

type AdminTab = 'overview' | 'menu' | 'orders' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Order Created',
  'Pending Approval',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending Verification',
  'Verified',
  'COD Pending Approval',
  'COD Approved',
];

export function AdminPage() {
  const {
    authReady,
    user,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    navigate,
    menuItems,
    menuFromFirestore,
    refreshMenu,
    kitchenSettings,
    refreshSettings,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Menu editing drafts
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>({});
  const [availDrafts, setAvailDrafts] = useState<Record<string, boolean>>({});
  const [savingDishId, setSavingDishId] = useState<string | null>(null);
  const [seedingMenu, setSeedingMenu] = useState(false);

  // Add New Dish state
  const [showAddDish, setShowAddDish] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<MenuCategory>('Biryani');
  const [newPrice, setNewPrice] = useState(249);
  const [newVeg, setNewVeg] = useState(false);
  const [newDesc, setNewDesc] = useState('');
  const [addingDish, setAddingDish] = useState(false);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<KitchenSettings>(kitchenSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(kitchenSettings);
  }, [kitchenSettings]);

  useEffect(() => {
    const pMap: Record<string, number> = {};
    const aMap: Record<string, boolean> = {};
    menuItems.forEach((m) => {
      pMap[m.id] = m.price;
      aMap[m.id] = m.available;
    });
    setPriceDrafts(pMap);
    setAvailDrafts(aMap);
  }, [menuItems]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setOrders([]);
      setInquiries([]);
      return;
    }

    setOrdersLoading(true);
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list: OrderRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderCode: String(data.orderCode || ''),
            userId: String(data.userId || ''),
            customerName: String(data.customerName || ''),
            customerPhone: String(data.customerPhone || ''),
            deliveryZone: (data.deliveryZone as DeliveryZone) || 'South Delhi',
            deliveryAddress: String(data.deliveryAddress || ''),
            landmark: data.landmark ? String(data.landmark) : undefined,
            notes: data.notes ? String(data.notes) : undefined,
            items: Array.isArray(data.items) ? data.items : [],
            promoCode: data.promoCode ? String(data.promoCode) : undefined,
            subtotal: Number(data.subtotal || 0),
            deliveryFee: Number(data.deliveryFee || 0),
            discount: Number(data.discount || 0),
            total: Number(data.total || 0),
            paymentMethod: (data.paymentMethod as PaymentMethod) || 'razorpay',
            paymentStatus: (data.paymentStatus as PaymentStatus) || 'Pending Verification',
            status: (data.status as OrderStatus) || 'Order Created',
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        setOrders(list);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    const inquiriesQuery = query(
      collection(db, 'inquiries'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );

    const unsubInquiries = onSnapshot(
      inquiriesQuery,
      (snap) => {
        const list: InquiryRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            phone: String(data.phone || ''),
            message: String(data.message || ''),
            status: data.status === 'Resolved' ? 'Resolved' : 'New',
            createdAt: data.createdAt,
          };
        });
        setInquiries(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      }
    );

    return () => {
      unsubOrders();
      unsubInquiries();
    };
  }, [authReady, isAdmin]);

  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const dishCounts: Record<string, number> = {};
    activeOrders.forEach((o) => {
      o.items.forEach((it) => {
        const baseName = it.name.split(' (')[0];
        dishCounts[baseName] = (dishCounts[baseName] || 0) + (it.qty || 1);
      });
    });
    const topDishEntry = Object.entries(dishCounts).sort((a, b) => b[1] - a[1])[0];
    return {
      revenue,
      totalOrders: orders.length,
      topDish: topDishEntry ? topDishEntry[0] : 'Chicken Biryani',
    };
  }, [orders]);

  const handleSeedMenu = async () => {
    setSeedingMenu(true);
    try {
      const batch = writeBatch(db);
      SEED_MENU_ITEMS.forEach((item) => {
        batch.set(doc(db, 'menuItems', item.id), {
          id: item.id,
          name: item.name,
          price: item.price,
          cat: item.cat,
          veg: item.veg,
          img: item.img,
          desc: item.desc,
          ingredients: item.ingredients || '',
          available: item.available,
          sortOrder: item.sortOrder,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await refreshMenu();
      showToast('Synced 21 dishes to Firestore catalog');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'menuItems');
    } finally {
      setSeedingMenu(false);
    }
  };

  const handleSaveDishRow = async (item: MenuItem) => {
    setSavingDishId(item.id);
    const nextPrice = Math.max(1, Math.min(50000, Number(priceDrafts[item.id] ?? item.price)));
    const nextAvail = availDrafts[item.id] ?? item.available;
    try {
      await setDoc(doc(db, 'menuItems', item.id), {
        id: item.id,
        name: item.name,
        price: nextPrice,
        cat: item.cat,
        veg: item.veg,
        img: item.img,
        desc: item.desc,
        ingredients: item.ingredients || '',
        available: nextAvail,
        sortOrder: item.sortOrder,
        updatedAt: serverTimestamp(),
      });
      await refreshMenu();
      showToast(`Updated ${item.name}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `menuItems/${item.id}`);
    } finally {
      setSavingDishId(null);
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);
    if (!slug || cleanName.length < 2) return;

    setAddingDish(true);
    try {
      await setDoc(doc(db, 'menuItems', slug), {
        id: slug,
        name: cleanName.slice(0, 100),
        price: Math.max(1, Math.min(50000, Number(newPrice))),
        cat: newCat,
        veg: newVeg,
        img: IMG_BIRYANI,
        desc: newDesc.trim().slice(0, 500) || 'Freshly prepared to order in Ruqaiya Kitchen.',
        available: true,
        sortOrder: menuItems.length + 1,
        updatedAt: serverTimestamp(),
      });
      setNewName('');
      setNewDesc('');
      setNewPrice(249);
      setShowAddDish(false);
      await refreshMenu();
      showToast(`Added ${cleanName} to menu`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `menuItems/${slug}`);
    } finally {
      setAddingDish(false);
    }
  };

  const handleUpdateOrder = async (
    order: OrderRecord,
    nextStatus: OrderStatus,
    nextPaymentStatus: PaymentStatus
  ) => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderTracking', order.orderCode), {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(`Order ${order.orderCode} updated to ${nextStatus}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'kitchen'), {
        openingTime: settingsDraft.openingTime,
        closingTime: settingsDraft.closingTime,
        minOrderValue: Number(settingsDraft.minOrderValue),
        freeDeliveryThreshold: Number(settingsDraft.freeDeliveryThreshold),
        southDelhiFee: Number(settingsDraft.southDelhiFee),
        centralDelhiFee: Number(settingsDraft.centralDelhiFee),
        westNorthDelhiFee: Number(settingsDraft.westNorthDelhiFee),
        updatedAt: serverTimestamp(),
      });
      await refreshSettings();
      showToast('Kitchen settings saved');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/kitchen');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResolveInquiry = async (id: string, nextStatus: 'New' | 'Resolved') => {
    try {
      await updateDoc(doc(db, 'inquiries', id), { status: nextStatus });
      showToast(`Inquiry marked ${nextStatus}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="flex-1 flex items-center justify-center p-gutter-xl">
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Verifying admin session...
        </p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-gutter-lg py-section-lg flex flex-col justify-center">
        <div className="rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary text-headline-md"
              aria-hidden="true"
            >
              shield_lock
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Ruqaiya Kitchen Admin Console
            </h1>
          </div>

          {!user ? (
            <>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sign in with the authorized Ruqaiya Kitchen Google account ({ADMIN_EMAIL}) to manage menu pricing, live Delhi orders, and delivery zone settings.
              </p>
              <div className="flex flex-wrap gap-gutter-md pt-2">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-gutter-lg py-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 cursor-pointer"
                >
                  Sign in with Google
                </button>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-gutter-lg py-3 rounded-md border border-light-outline dark:border-dark-outline text-label-lg hover:border-champagne-gold cursor-pointer"
                >
                  Back to Storefront
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Signed in as <strong className="text-dark-on-surface">{user.email}</strong>. This account does not have Ruqaiya Kitchen admin permissions.
              </p>
              <div className="flex flex-wrap gap-gutter-md pt-2">
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-gutter-lg py-3 rounded-md border border-champagne-gold text-light-primary dark:text-dark-primary text-label-lg cursor-pointer"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-gutter-lg py-3 rounded-md border border-light-outline dark:border-dark-outline text-label-lg cursor-pointer"
                >
                  Back to Storefront
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col lg:flex-row">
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
            <span className="w-2.5 h-2.5 rounded-full bg-success" title="Kitchen Online" />
          </div>

          <nav className="flex lg:flex-col gap-gutter-xs overflow-x-auto">
            {(
              [
                { id: 'overview', icon: 'dashboard', label: 'Overview' },
                { id: 'menu', icon: 'restaurant_menu', label: 'Menu & Prices' },
                { id: 'orders', icon: 'receipt_long', label: 'Orders' },
                { id: 'settings', icon: 'local_shipping', label: 'Delivery & Hours' },
              ] as { id: AdminTab; icon: string; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md text-label-lg text-left whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-gutter-sm text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-gutter-sm text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-dark-error cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span>Sign Out ({user.email})</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <main className="flex-1 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Security Notice */}
        <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold px-gutter-md py-3 flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              shield_lock
            </span>
            <span className="text-body-sm">
              Protected Admin View — Secured via Firebase Auth &amp; Firestore Role Rules.
            </span>
          </div>
          <span className="text-label-sm font-mono text-light-primary dark:text-dark-primary">
            DELHI CLOUD KITCHEN
          </span>
        </div>

        {/* Tab: Overview */}
        {activeTab === 'overview' && (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Kitchen Performance</h1>
              {!menuFromFirestore && (
                <button
                  type="button"
                  disabled={seedingMenu}
                  onClick={handleSeedMenu}
                  className="px-gutter-md py-2 rounded-md border border-champagne-gold text-dark-primary text-label-md hover:bg-dark-surface-container-high cursor-pointer disabled:opacity-50"
                >
                  {seedingMenu ? 'Syncing Catalog...' : 'Sync 21 Default Dishes to Database'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Order Revenue
                </p>
                <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums mt-1">
                  ₹{kpis.revenue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Orders
                </p>
                <p className="font-headline text-headline-lg tabular-nums mt-1">
                  {kpis.totalOrders}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Top Dish
                </p>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1 truncate">
                  {kpis.topDish}
                </p>
              </div>
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Delhi Zones
                </p>
                <p className="font-headline text-headline-lg tabular-nums mt-1">3</p>
              </div>
            </div>

            {/* Customer Inquiries */}
            <div className="flex flex-col gap-gutter-md pt-gutter-md">
              <h2 className="font-headline text-headline-md">Recent Customer Inquiries</h2>
              {inquiries.length === 0 ? (
                <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No customer inquiries received yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="p-gutter-md">Sender</th>
                        <th className="p-gutter-md">Phone</th>
                        <th className="p-gutter-md">Message</th>
                        <th className="p-gutter-md">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                      {inquiries.map((inq) => (
                        <tr key={inq.id}>
                          <td className="p-gutter-md">{inq.name}</td>
                          <td className="p-gutter-md tabular-nums">{inq.phone}</td>
                          <td className="p-gutter-md max-w-md">{inq.message}</td>
                          <td className="p-gutter-md">
                            <button
                              type="button"
                              onClick={() =>
                                void handleResolveInquiry(
                                  inq.id,
                                  inq.status === 'New' ? 'Resolved' : 'New'
                                )
                              }
                              className={`px-3 py-1 rounded-DEFAULT text-label-sm cursor-pointer ${
                                inq.status === 'Resolved'
                                  ? 'bg-success text-on-success'
                                  : 'bg-warning text-on-warning'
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

        {/* Tab: Menu & Prices */}
        {activeTab === 'menu' && (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-lg">Menu, Prices &amp; Availability</h2>
              <div className="flex flex-wrap gap-gutter-sm">
                {!menuFromFirestore && (
                  <button
                    type="button"
                    disabled={seedingMenu}
                    onClick={handleSeedMenu}
                    className="px-gutter-md py-2.5 rounded-md border border-champagne-gold text-dark-primary text-label-md cursor-pointer disabled:opacity-50"
                  >
                    {seedingMenu ? 'Syncing...' : 'Sync Default Catalog'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddDish((v) => !v)}
                  className="px-gutter-md py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg whitespace-nowrap cursor-pointer"
                >
                  {showAddDish ? 'Cancel' : '+ Add New Dish'}
                </button>
              </div>
            </div>

            {showAddDish && (
              <form
                onSubmit={handleCreateDish}
                className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
              >
                <input
                  type="text"
                  required
                  placeholder="Dish Name (e.g. Paneer Tikka Masala)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                />
                <div className="flex gap-gutter-sm">
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as MenuCategory)}
                    className="flex-1 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  >
                    <option value="Biryani">Biryani</option>
                    <option value="Curries">Curries</option>
                    <option value="Kebabs">Kebabs</option>
                    <option value="Chinese">Chinese</option>
                    <option value="Breads">Breads</option>
                    <option value="Desserts">Desserts</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-28 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Short description..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="md:col-span-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                />
                <div className="md:col-span-2 flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-body-md cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newVeg}
                      onChange={(e) => setNewVeg(e.target.checked)}
                      className="rounded-sm text-champagne-gold"
                    />
                    <span>Pure Vegetarian</span>
                  </label>
                  <button
                    type="submit"
                    disabled={addingDish}
                    className="px-gutter-lg py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-50"
                  >
                    {addingDish ? 'Saving...' : 'Save Dish'}
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="p-gutter-md">Dish</th>
                    <th className="p-gutter-md">Category</th>
                    <th className="p-gutter-md">Price (₹)</th>
                    <th className="p-gutter-md">Available</th>
                    <th className="p-gutter-md">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                  {menuItems.map((item) => {
                    const draftPrice = priceDrafts[item.id] ?? item.price;
                    const draftAvail = availDrafts[item.id] ?? item.available;
                    const changed = draftPrice !== item.price || draftAvail !== item.available;

                    return (
                      <tr key={item.id}>
                        <td className="p-gutter-md">{item.name}</td>
                        <td className="p-gutter-md">{item.cat}</td>
                        <td className="p-gutter-md">
                          <input
                            type="number"
                            min={1}
                            max={50000}
                            value={draftPrice}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [item.id]: Number(e.target.value),
                              }))
                            }
                            className="w-24 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 py-1 tabular-nums"
                          />
                        </td>
                        <td className="p-gutter-md">
                          <input
                            type="checkbox"
                            checked={draftAvail}
                            onChange={(e) =>
                              setAvailDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                            className="rounded-sm text-champagne-gold"
                          />
                        </td>
                        <td className="p-gutter-md">
                          <button
                            type="button"
                            disabled={savingDishId === item.id || (!changed && menuFromFirestore)}
                            onClick={() => void handleSaveDishRow(item)}
                            className="px-3 py-1 rounded-DEFAULT border border-champagne-gold text-dark-primary text-label-md hover:bg-dark-surface-container-high disabled:opacity-40 cursor-pointer"
                          >
                            {savingDishId === item.id ? 'Saving...' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab: Orders */}
        {activeTab === 'orders' && (
          <section className="flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-lg">Live Delhi Orders</h2>
            {ordersLoading ? (
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Loading live orders...
              </p>
            ) : orders.length === 0 ? (
              <div className="p-gutter-xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-center">
                <p className="text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No orders have been placed yet. Submit an order on the Checkout page to see it arrive here live.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="p-gutter-md">Order ID</th>
                      <th className="p-gutter-md">Customer &amp; Zone</th>
                      <th className="p-gutter-md">Payment</th>
                      <th className="p-gutter-md">Total</th>
                      <th className="p-gutter-md">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="p-gutter-md font-mono text-light-primary dark:text-dark-primary whitespace-nowrap">
                          {order.orderCode}
                        </td>
                        <td className="p-gutter-md">
                          <p>{order.customerName} • {order.deliveryZone}</p>
                          <p className="text-body-sm text-dark-on-surface-variant tabular-nums">
                            {order.customerPhone}
                          </p>
                        </td>
                        <td className="p-gutter-md">
                          <select
                            aria-label={`Payment status for ${order.orderCode}`}
                            value={order.paymentStatus}
                            onChange={(e) =>
                              void handleUpdateOrder(
                                order,
                                order.status,
                                e.target.value as PaymentStatus
                              )
                            }
                            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 py-1 text-body-sm"
                          >
                            {PAYMENT_STATUSES.map((ps) => (
                              <option key={ps} value={ps}>
                                {ps}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-gutter-md tabular-nums">₹{order.total}</td>
                        <td className="p-gutter-md">
                          <select
                            aria-label={`Order status for ${order.orderCode}`}
                            value={order.status}
                            onChange={(e) =>
                              void handleUpdateOrder(
                                order,
                                e.target.value as OrderStatus,
                                order.paymentStatus
                              )
                            }
                            className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 py-1 text-body-sm"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Tab: Delivery & Hours */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-lg">
                Delhi Delivery Zones &amp; Opening Hours
              </h2>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-gutter-lg py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                <h3 className="text-title-lg">Kitchen Operating Hours</h3>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Opening Time</span>
                  <input
                    type="time"
                    value={settingsDraft.openingTime}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, openingTime: e.target.value }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Closing Time</span>
                  <input
                    type="time"
                    value={settingsDraft.closingTime}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, closingTime: e.target.value }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
                  />
                </label>
              </div>

              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                <h3 className="text-title-lg">Minimum Order &amp; Free Delivery</h3>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Minimum Order Value (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={settingsDraft.minOrderValue}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, minOrderValue: Number(e.target.value) }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Free Delivery Threshold (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={settingsDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        freeDeliveryThreshold: Number(e.target.value),
                      }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                  />
                </label>
              </div>

              <div className="md:col-span-2 p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">South Delhi Fee (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={settingsDraft.southDelhiFee}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, southDelhiFee: Number(e.target.value) }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">Central Delhi Fee (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={settingsDraft.centralDelhiFee}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, centralDelhiFee: Number(e.target.value) }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-md">West &amp; North Delhi Fee (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={settingsDraft.westNorthDelhiFee}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        westNorthDelhiFee: Number(e.target.value),
                      }))
                    }
                    className="rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 tabular-nums"
                  />
                </label>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
