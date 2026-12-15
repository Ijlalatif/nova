import type { Order, UserRole } from '../api/types';

const STAFF: UserRole[] = [
  'superadmin',
  'admin',
  'manager',
  'waiter',
  'kitchen',
  'cashier',
];

const MANAGER: UserRole[] = ['superadmin', 'admin', 'manager'];

export const roleLabels: Record<UserRole, string> = {
  superadmin: 'Super Admin',
  admin: 'Administrator',
  manager: 'Manager',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
  cashier: 'Cashier',
  customer: 'Customer',
};

export function isStaff(role?: UserRole | null) {
  return !!role && STAFF.includes(role);
}

export function isManager(role?: UserRole | null) {
  return !!role && MANAGER.includes(role);
}

export function nextStatus(order: Pick<Order, 'status' | 'type'>) {
  switch (order.status) {
    case 'pending':
      return 'confirmed';
    case 'confirmed':
      return 'preparing';
    case 'preparing':
      return 'ready';
    case 'ready':
      return order.type === 'delivery' ? 'out-for-delivery' : 'completed';
    case 'out-for-delivery':
      return 'delivered';
    case 'delivered':
      return 'completed';
    default:
      return null;
  }
}
