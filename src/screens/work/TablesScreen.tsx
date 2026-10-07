import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { RestaurantTable } from '../../api/types';
import { EmptyState, Screen } from '../../components/ui';
import { PageHeader } from './PageHeader';

const cycle = ['available', 'occupied', 'reserved', 'cleaning'] as const;

const tones: Record<string, { border: string; bg: string; fg: string }> = {
  occupied: { border: '#FCA5A5', bg: '#FEF2F2', fg: '#991B1B' },
  reserved: { border: '#FCD34D', bg: '#FFFBEB', fg: '#92400E' },
  available: { border: '#6EE7B7', bg: '#ECFDF5', fg: '#047857' },
  cleaning: { border: '#CBD5E1', bg: '#F8FAFC', fg: '#334155' },
};

export function TablesScreen() {
  const { width } = useWindowDimensions();
  const tile = Math.floor((Math.min(width, 1120) - 52) / 3);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ tables: RestaurantTable[] }>('/meta?resource=tables');
      setTables([...(data.tables ?? [])].sort((a, b) => a.number - b.number));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load tables');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 12000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const cycleTable = async (table: RestaurantTable) => {
    const index = cycle.indexOf(table.status);
    const status = cycle[(index + 1) % cycle.length];
    try {
      await api('/meta', {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'table',
          id: table.id,
          status,
          currentOrderId: status === 'available' ? null : table.currentOrderId,
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update table');
    }
  };

  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader
        title="Table Management"
        description="Tap a table to cycle status"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {tables.length === 0 && !error ? (
        <EmptyState title="No tables yet" body="Floor tables from the website will appear here." />
      ) : (
        <View style={styles.grid}>
          {tables.map(table => {
            const tone = tones[table.status] ?? tones.available;
            return (
              <Pressable
                key={table.id}
                onPress={() => cycleTable(table)}
                style={[
                  styles.table,
                  { width: tile, height: tile, backgroundColor: tone.bg, borderColor: tone.border },
                ]}>
                <Text style={[styles.number, { color: tone.fg }]}>{table.number}</Text>
                <Text style={[styles.status, { color: tone.fg }]}>{table.status}</Text>
                <Text style={styles.seats}>{table.seats} seats</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: '#B91C1C', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  table: {
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { fontSize: 28, fontWeight: '800' },
  status: { marginTop: 6, fontWeight: '700', textTransform: 'capitalize' },
  seats: { marginTop: 4, fontSize: 11, color: '#6B6578' },
});
