export type UserRole =
  | 'superadmin'
  | 'admin'
  | 'manager'
  | 'waiter'
  | 'kitchen'
  | 'cashier'
  | 'customer';

export type OrderType = 'dine-in' | 'takeaway' | 'delivery';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out-for-delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'card' | 'cash' | 'cod' | 'wallet';

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  emailVerified: boolean;
  phone?: string;
  walletBalance?: number;
  restaurantId?: string;
  restaurantName?: string;
};

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  image: string;
  isActive: boolean;
};

export type StaffPerformance = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  ordersHandled: number;
  ordersCompleted: number;
  activeOrders: number;
  revenue: number;
};

export type Address = {
  id: string;
  userId: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  postcode: string;
  isDefault: boolean;
};

export type MenuVariant = {
  id: string;
  name: string;
  priceModifier: number;
};

export type MenuAddon = {
  id: string;
  name: string;
  price: number;
};

export type MenuItem = {
  id: string;
  categoryId: string;
  subcategoryId?: string;
  name: string;
  description: string;
  image: string;
  basePrice: number;
  sizes: MenuVariant[];
  addons: MenuAddon[];
  isAvailable: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  prepTimeMinutes: number;
  tags: string[];
  discountPercent?: number;
};

export type MenuCategory = {
  id: string;
  name: string;
  description: string;
  image: string;
  sortOrder: number;
  subcategories: { id: string; name: string }[];
};

export type OrderItem = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  sizeName?: string;
  addons: { name: string; price: number }[];
  notes?: string;
  subtotal: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  type: OrderType;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  tableNumber?: string;
  deliveryAddress?: Address;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  priority: 'normal' | 'high';
  timeline: { status: OrderStatus; timestamp: string; note?: string }[];
  createdAt: string;
  updatedAt: string;
};

export type Ingredient = {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  minStock: number;
  expiryDate?: string;
  supplier?: string;
};

export type RestaurantTable = {
  id: string;
  number: number;
  seats: number;
  status: 'available' | 'occupied' | 'reserved' | 'cleaning';
  currentOrderId?: string;
  updatedAt: string;
};

export type RestaurantSettings = {
  name: string;
  tagline: string;
  email: string;
  supportEmail: string;
  phone: string;
  address: string;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  openingHours: string;
};

export type AnalyticsSummary = {
  revenue: number;
  orders: number;
  customers: number;
  inventoryAlerts: number;
  averageOrderValue: number;
  popularDishes: { name: string; count: number; revenue: number }[];
  revenueTrend?: { date: string; revenue: number }[];
  ordersPerDay?: { date: string; count: number }[];
  customerRetention?: { month: string; returning: number; new: number }[];
};

export type StaffUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  walletBalance: number;
  restaurantId?: string;
};

export type Coupon = {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string;
};

export type Quote = {
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  total: number;
  settings: RestaurantSettings;
};
