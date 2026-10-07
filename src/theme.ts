export const colors = {
  bg: '#F7F5FC',
  surface: '#FFFFFF',
  ink: '#14111C',
  muted: '#6B6578',
  line: '#E8E2F2',
  violet: '#6D28D9',
  violetDeep: '#4C1D95',
  indigo: '#4338CA',
  soft: '#F3EEFF',
  gold: '#D97706',
  amber: '#B45309',
  amberBg: '#FEF3C7',
  green: '#047857',
  greenBg: '#D1FAE5',
  red: '#B91C1C',
  redBg: '#FEE2E2',
  white: '#FFFFFF',
};

export const statusColor: Record<string, { fg: string; bg: string }> = {
  pending: { fg: '#92400E', bg: '#FEF3C7' },
  confirmed: { fg: '#3730A3', bg: '#E0E7FF' },
  preparing: { fg: '#5B21B6', bg: '#EDE9FE' },
  ready: { fg: '#047857', bg: '#D1FAE5' },
  'out-for-delivery': { fg: '#075985', bg: '#E0F2FE' },
  delivered: { fg: '#0F766E', bg: '#CCFBF1' },
  completed: { fg: '#166534', bg: '#DCFCE7' },
  cancelled: { fg: '#991B1B', bg: '#FEE2E2' },
  available: { fg: '#047857', bg: '#D1FAE5' },
  occupied: { fg: '#5B21B6', bg: '#EDE9FE' },
  reserved: { fg: '#92400E', bg: '#FEF3C7' },
  cleaning: { fg: '#075985', bg: '#E0F2FE' },
};

export const shadow = {
  shadowColor: '#2A1848',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
};
