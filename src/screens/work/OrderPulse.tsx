import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { Order, OrderStatus } from '../../api/types';
import { ChartCard, MixBar } from '../../components/charts';
import { labelize } from '../../lib/format';
import { statusColor } from '../../theme';

const sets: Record<string, OrderStatus[]> = {
  floor: ['pending', 'confirmed', 'preparing', 'ready'],
  kitchen: ['confirmed', 'preparing', 'ready', 'completed'],
  all: ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'],
};

export function OrderPulse({ focus }: { focus: 'floor' | 'kitchen' | 'all' }) {
  const [orders, setOrders] = useState<Order[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await api<{ orders: Order[] }>('/orders');
      setOrders(data.orders ?? []);
    } catch {
      setOrders([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 12000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const wanted = sets[focus];
  const parts = wanted.map(status => ({
    label: labelize(status === 'confirmed' && focus === 'kitchen' ? 'new' : status),
    value: orders.filter(order => order.status === status).length,
    color: statusColor[status]?.fg ?? '#6D28D9',
  }));

  return (
    <ChartCard title="Live mix" hint="Counted from the same orders as the website">
      <MixBar parts={parts} />
    </ChartCard>
  );
}
