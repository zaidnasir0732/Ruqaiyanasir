export type MenuCategory =
  | 'Biryani'
  | 'Curries'
  | 'Kebabs'
  | 'Chinese'
  | 'Breads'
  | 'Desserts';

export type DeliveryZone =
  | 'South Delhi'
  | 'Central Delhi'
  | 'West & North Delhi';

export type PaymentMethod = 'razorpay' | 'cod';

export type PaymentStatus =
  | 'Pending Verification'
  | 'Verified'
  | 'COD Pending Approval'
  | 'COD Approved';

export type OrderStatus =
  | 'Order Created'
  | 'Pending Approval'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PageView =
  | 'home'
  | 'menu'
  | 'dish-detail'
  | 'checkout'
  | 'about'
  | 'contact'
  | 'policies'
  | 'admin';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  cat: MenuCategory;
  veg: boolean;
  img: string;
  desc: string;
  ingredients?: string;
  available: boolean;
  sortOrder: number;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  portion?: string;
  spice?: string;
  addons?: string[];
}

export interface OrderItemPayload {
  name: string;
  price: number;
  qty: number;
  portion?: string;
  spice?: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryZone: DeliveryZone;
  deliveryAddress: string;
  landmark?: string;
  notes?: string;
  items: OrderItemPayload[];
  promoCode?: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTrackingRecord {
  orderId: string;
  orderCode: string;
  deliveryZone: DeliveryZone;
  itemCount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KitchenSettings {
  openingTime: string;
  closingTime: string;
  minOrderValue: number;
  freeDeliveryThreshold: number;
  southDelhiFee: number;
  centralDelhiFee: number;
  westNorthDelhiFee: number;
}

export interface InquiryRecord {
  id: string;
  name: string;
  phone: string;
  message: string;
  status: 'New' | 'Resolved';
  createdAt?: unknown;
}
