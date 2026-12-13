import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { DEFAULT_KITCHEN_SETTINGS, SEED_MENU_ITEMS } from '../data/seedMenu';
import {
  CartItem,
  KitchenSettings,
  MenuCategory,
  MenuItem,
  PageView,
} from '../types';

const DEFAULT_CART: CartItem[] = [
  { id: 'chicken-biryani', name: 'Chicken Biryani', price: 249, qty: 1 },
  { id: 'butter-chicken', name: 'Butter Chicken', price: 299, qty: 1 },
];

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem('rk_cart');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CART;
}

function loadInitialTrackingCode(): string {
  try {
    return localStorage.getItem('rk_last_order') || '';
  } catch {
    return '';
  }
}

interface StoreContextValue {
  page: PageView;
  navigate: (next: PageView, opts?: { dishId?: string; category?: MenuCategory | 'All' }) => void;
  selectedDishId: string;
  setSelectedDishId: (id: string) => void;
  menuCategoryFilter: MenuCategory | 'All';
  setMenuCategoryFilter: (cat: MenuCategory | 'All') => void;
  menuItems: MenuItem[];
  menuFromFirestore: boolean;
  menuLoading: boolean;
  refreshMenu: () => Promise<void>;
  kitchenSettings: KitchenSettings;
  refreshSettings: () => Promise<void>;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'qty'>, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (index: number, delta: number) => void;
  clearCart: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  lastTrackingCode: string;
  setLastTrackingCode: (code: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<PageView>('home');
  const [selectedDishId, setSelectedDishId] = useState<string>('chicken-biryani');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<MenuCategory | 'All'>('All');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(SEED_MENU_ITEMS);
  const [menuFromFirestore, setMenuFromFirestore] = useState<boolean>(false);
  const [menuLoading, setMenuLoading] = useState<boolean>(true);
  const [kitchenSettings, setKitchenSettings] = useState<KitchenSettings>(DEFAULT_KITCHEN_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);
  const [lastTrackingCode, setLastTrackingCodeState] = useState<string>(loadInitialTrackingCode);
  const [toast, setToast] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState<boolean>(false);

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
      // ignore storage errors
    }
  }, [cart]);

  const setLastTrackingCode = useCallback((code: string) => {
    setLastTrackingCodeState(code);
    try {
      if (code) localStorage.setItem('rk_last_order', code);
      else localStorage.removeItem('rk_last_order');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', u.uid));
          setHasAdminDoc(adminSnap.exists());
        } catch {
          setHasAdminDoc(false);
        }
      } else {
        setHasAdminDoc(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAdmin = Boolean(
    user &&
      ((user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL) || hasAdminDoc)
  );

  const refreshMenu = useCallback(async () => {
    setMenuLoading(true);
    try {
      const q = query(collection(db, 'menuItems'), orderBy('sortOrder', 'asc'), limit(100));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const loaded: MenuItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            price: Number(data.price || 0),
            cat: (data.cat as MenuCategory) || 'Biryani',
            veg: Boolean(data.veg),
            img: String(data.img || ''),
            desc: String(data.desc || ''),
            ingredients: data.ingredients ? String(data.ingredients) : undefined,
            available: data.available !== false,
            sortOrder: Number(data.sortOrder ?? 99),
          };
        });
        setMenuItems(loaded);
        setMenuFromFirestore(true);
      } else {
        setMenuItems(SEED_MENU_ITEMS);
        setMenuFromFirestore(false);
      }
    } catch (error) {
      // Fall back gracefully to bundled menu on read error while logging diagnostic
      console.warn('Unable to load Firestore menu, using catalog defaults.', error);
      setMenuItems(SEED_MENU_ITEMS);
      setMenuFromFirestore(false);
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'kitchen'));
      if (snap.exists()) {
        const d = snap.data();
        setKitchenSettings({
          openingTime: String(d.openingTime || DEFAULT_KITCHEN_SETTINGS.openingTime),
          closingTime: String(d.closingTime || DEFAULT_KITCHEN_SETTINGS.closingTime),
          minOrderValue: Number(d.minOrderValue ?? DEFAULT_KITCHEN_SETTINGS.minOrderValue),
          freeDeliveryThreshold: Number(
            d.freeDeliveryThreshold ?? DEFAULT_KITCHEN_SETTINGS.freeDeliveryThreshold
          ),
          southDelhiFee: Number(d.southDelhiFee ?? DEFAULT_KITCHEN_SETTINGS.southDelhiFee),
          centralDelhiFee: Number(d.centralDelhiFee ?? DEFAULT_KITCHEN_SETTINGS.centralDelhiFee),
          westNorthDelhiFee: Number(
            d.westNorthDelhiFee ?? DEFAULT_KITCHEN_SETTINGS.westNorthDelhiFee
          ),
        });
      }
    } catch (error) {
      console.warn('Unable to load kitchen settings, using defaults.', error);
    }
  }, []);

  useEffect(() => {
    void refreshMenu();
    void refreshSettings();
  }, [refreshMenu, refreshSettings]);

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

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'auth/google');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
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
        menuFromFirestore,
        menuLoading,
        refreshMenu,
        kitchenSettings,
        refreshSettings,
        cart,
        addToCart,
        updateCartQty,
        clearCart,
        cartDrawerOpen,
        setCartDrawerOpen,
        lastTrackingCode,
        setLastTrackingCode,
        toast,
        showToast,
        authReady,
        user,
        isAdmin,
        signInWithGoogle,
        signOutUser,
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
