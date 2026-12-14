import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ADMIN_EMAIL,
  DEFAULT_KITCHEN_SETTINGS,
  SEED_MENU_ITEMS,
} from '../data/seedMenu';
import {
  CartItem,
  InquiryRecord,
  KitchenSettings,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderTrackingRecord,
  PageView,
} from '../types';

const DEFAULT_CART: CartItem[] = [
  { id: 'chicken-biryani', name: 'Chicken Biryani', price: 249, qty: 1 },
  { id: 'butter-chicken', name: 'Butter Chicken', price: 299, qty: 1 },
];

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return fallback;
}

interface StoreContextValue {
  page: PageView;
  navigate: (next: PageView, opts?: { dishId?: string; category?: MenuCategory | 'All' }) => void;
  selectedDishId: string;
  setSelectedDishId: (id: string) => void;
  menuCategoryFilter: MenuCategory | 'All';
  setMenuCategoryFilter: (cat: MenuCategory | 'All') => void;
  menuItems: MenuItem[];
  setMenuItems: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  kitchenSettings: KitchenSettings;
  updateKitchenSettings: (s: KitchenSettings) => void;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'qty'>, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (index: number, delta: number) => void;
  clearCart: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  orders: OrderRecord[];
  placeOrder: (order: OrderRecord, tracking: OrderTrackingRecord) => void;
  updateOrderStatus: (orderCode: string, status: OrderRecord['status'], paymentStatus?: OrderRecord['paymentStatus']) => void;
  inquiries: InquiryRecord[];
  addInquiry: (inq: Omit<InquiryRecord, 'id' | 'createdAt'>) => void;
  resolveInquiry: (id: string) => void;
  lastTrackingCode: string;
  setLastTrackingCode: (code: string) => void;
  orderHistoryOpen: boolean;
  setOrderHistoryOpen: (open: boolean) => void;
  reorderOrder: (order: OrderRecord, openCheckout?: boolean) => void;
  conciergeModalOpen: boolean;
  setConciergeModalOpen: (open: boolean) => void;
  handi3DModalOpen: boolean;
  setHandi3DModalOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  isAdminLoggedIn: boolean;
  adminEmail: string;
  loginAdmin: (email: string) => void;
  logoutAdmin: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<PageView>('home');
  const [selectedDishId, setSelectedDishId] = useState<string>('chicken-biryani');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<MenuCategory | 'All'>('All');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(() =>
    loadStored<MenuItem[]>('rk_menu_items', SEED_MENU_ITEMS)
  );

  const [kitchenSettings, setKitchenSettings] = useState<KitchenSettings>(() =>
    loadStored<KitchenSettings>('rk_settings', DEFAULT_KITCHEN_SETTINGS)
  );

  const [cart, setCart] = useState<CartItem[]>(() =>
    loadStored<CartItem[]>('rk_cart', DEFAULT_CART)
  );

  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadStored<OrderRecord[]>('rk_orders', [
      {
        id: 'ord_sample_8492',
        orderCode: 'RK-DEL-8492',
        userId: '',
        customerName: 'Zainab Khan',
        customerPhone: '+91 98110 54321',
        deliveryZone: 'South Delhi',
        deliveryAddress: 'B-14, Greater Kailash 1, New Delhi',
        landmark: 'Near M Block Market',
        notes: 'Ring bell once',
        items: [
          { name: 'Chicken Biryani', price: 249, qty: 1 },
          { name: 'Butter Chicken', price: 299, qty: 1 },
        ],
        subtotal: 548,
        deliveryFee: 40,
        discount: 0,
        total: 588,
        paymentMethod: 'razorpay',
        paymentStatus: 'Verified',
        status: 'Preparing',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ])
  );

  const [inquiries, setInquiries] = useState<InquiryRecord[]>(() =>
    loadStored<InquiryRecord[]>('rk_inquiries', [
      {
        id: 'inq_sample_1',
        name: 'Kabir Malhotra',
        phone: '+91 98765 43210',
        message: 'Do you cater for a 25-person family dinner in Connaught Place on Friday?',
        status: 'New',
        createdAt: new Date().toISOString(),
      },
    ])
  );

  const [lastTrackingCode, setLastTrackingCodeState] = useState<string>(() =>
    loadStored<string>('rk_last_order', 'RK-DEL-8492')
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false);
  const [conciergeModalOpen, setConciergeModalOpen] = useState(false);
  const [handi3DModalOpen, setHandi3DModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() =>
    loadStored<boolean>('rk_admin_logged_in', true)
  );
  const [adminEmail, setAdminEmail] = useState<string>(ADMIN_EMAIL);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem('rk_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('rk_menu_items', JSON.stringify(menuItems));
    } catch {
      // ignore
    }
  }, [menuItems]);

  useEffect(() => {
    try {
      localStorage.setItem('rk_settings', JSON.stringify(kitchenSettings));
    } catch {
      // ignore
    }
  }, [kitchenSettings]);

  useEffect(() => {
    try {
      localStorage.setItem('rk_orders', JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('rk_inquiries', JSON.stringify(inquiries));
    } catch {
      // ignore
    }
  }, [inquiries]);

  const setLastTrackingCode = useCallback((code: string) => {
    setLastTrackingCodeState(code);
    try {
      if (code) localStorage.setItem('rk_last_order', JSON.stringify(code));
      else localStorage.removeItem('rk_last_order');
    } catch {
      // ignore
    }
  }, []);

  const navigate = useCallback(
    (next: PageView, opts?: { dishId?: string; category?: MenuCategory | 'All' }) => {
      if (opts?.dishId) setSelectedDishId(opts.dishId);
      if (opts?.category) setMenuCategoryFilter(opts.category);
      setPage(next);
      setCartDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const addToCart = useCallback(
    (item: Omit<CartItem, 'qty'>, qty = 1, openDrawer = false) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.name === item.name && i.price === item.price && i.spice === item.spice
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], qty: updated[idx].qty + qty };
          return updated;
        }
        return [...prev, { ...item, qty }];
      });
      if (openDrawer) {
        setCartDrawerOpen(true);
      } else {
        showToast(`Added ${item.name} to bag`);
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback((index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      const newQty = item.qty + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...item, qty: newQty };
      }
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const placeOrder = useCallback(
    (order: OrderRecord) => {
      setOrders((prev) => [order, ...prev]);
      setLastTrackingCode(order.orderCode);
      clearCart();
    },
    [clearCart, setLastTrackingCode]
  );

  const reorderOrder = useCallback(
    (order: OrderRecord, openCheckout = false) => {
      const itemsToAdd: CartItem[] = order.items.map((it) => ({
        id: it.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: it.name,
        price: it.price,
        qty: it.qty,
        portion: it.portion,
        spice: it.spice,
      }));

      setCart(itemsToAdd);
      setOrderHistoryOpen(false);
      showToast(`Loaded ${itemsToAdd.length} items from ${order.orderCode} into bag`);

      if (openCheckout) {
        navigate('checkout');
      } else {
        setCartDrawerOpen(true);
      }
    },
    [navigate, showToast]
  );

  const updateOrderStatus = useCallback(
    (
      orderCode: string,
      status: OrderRecord['status'],
      paymentStatus?: OrderRecord['paymentStatus']
    ) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.orderCode === orderCode
            ? {
                ...o,
                status,
                paymentStatus: paymentStatus || o.paymentStatus,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
    },
    []
  );

  const addInquiry = useCallback(
    (inq: Omit<InquiryRecord, 'id' | 'createdAt'>) => {
      const full: InquiryRecord = {
        ...inq,
        id: `inq_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setInquiries((prev) => [full, ...prev]);
    },
    []
  );

  const resolveInquiry = useCallback((id: string) => {
    setInquiries((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: i.status === 'New' ? 'Resolved' : 'New' } : i
      )
    );
  }, []);

  const updateKitchenSettings = useCallback((s: KitchenSettings) => {
    setKitchenSettings(s);
  }, []);

  const loginAdmin = useCallback((email: string) => {
    setAdminEmail(email);
    setIsAdminLoggedIn(true);
    try {
      localStorage.setItem('rk_admin_logged_in', 'true');
    } catch {
      // ignore
    }
  }, []);

  const logoutAdmin = useCallback(() => {
    setIsAdminLoggedIn(false);
    try {
      localStorage.setItem('rk_admin_logged_in', 'false');
    } catch {
      // ignore
    }
  }, []);

  return (
    <StoreContext.Provider
      value={{
        page,
        navigate,
        selectedDishId,
        setSelectedDishId,
        menuCategoryFilter,
        setMenuCategoryFilter,
        menuItems,
        setMenuItems,
        kitchenSettings,
        updateKitchenSettings,
        cart,
        addToCart,
        updateCartQty,
        clearCart,
        cartDrawerOpen,
        setCartDrawerOpen,
        orders,
        placeOrder,
        updateOrderStatus,
        inquiries,
        addInquiry,
        resolveInquiry,
        lastTrackingCode,
        setLastTrackingCode,
        orderHistoryOpen,
        setOrderHistoryOpen,
        reorderOrder,
        conciergeModalOpen,
        setConciergeModalOpen,
        handi3DModalOpen,
        setHandi3DModalOpen,
        toast,
        showToast,
        isAdminLoggedIn,
        adminEmail,
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
