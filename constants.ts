
export const COLORS = {
  KIRANA_GREEN: '#075E54', // WhatsApp Green
  PROFIT_EMERALD: '#10B981',
  TRUST_BLUE: '#1A73E8',
  ALERT_RED: '#EF4444',
  WARNING_ORANGE: '#F59E0B'
};

export const MOCK_PRODUCTS: any[] = [
  { id: '1', name: 'Maggi Noodles', buyPrice: 12, sellPrice: 15, quantity: 45, unit: 'packet', lastUpdated: Date.now() },
  { id: '2', name: 'Tata Salt 1kg', buyPrice: 20, sellPrice: 24, quantity: 8, unit: 'kg', lastUpdated: Date.now() },
  { id: '3', name: 'Fortune Oil 1L', buyPrice: 140, sellPrice: 165, quantity: 20, unit: 'bottle', lastUpdated: Date.now() },
  { id: '4', name: 'Parle-G 10rs', buyPrice: 8, sellPrice: 10, quantity: 100, unit: 'packet', lastUpdated: Date.now() }
];

export const MOCK_TRANSACTIONS: any[] = [
  { id: 't1', productId: '1', productName: 'Maggi Noodles', type: 'SELL', quantity: 3, pricePerUnit: 15, totalAmount: 45, timestamp: Date.now() - 3600000 },
  { id: 't2', productId: '4', productName: 'Parle-G 10rs', type: 'SELL', quantity: 5, pricePerUnit: 10, totalAmount: 50, timestamp: Date.now() - 7200000 }
];
