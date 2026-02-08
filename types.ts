
export interface Product {
  id: string;
  name: string;
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  soldCount: number;
  lastUpdated: number;
  isDraft?: boolean;
}

export interface Transaction {
  id: string;
  productId: string;
  productName: string;
  type: 'BUY' | 'SELL';
  quantity: number;
  pricePerUnit: number;
  buyPriceAtSale?: number;
  totalAmount: number;
  timestamp: number;
}

export interface BakiEntry {
  id: string;
  name: string;
  amount: number;
  date: string;
  type: 'RECEIVE' | 'PAY';
  interestRate?: number;
  timestamp: number;
  category?: string;
  reminderTime?: string;
  reminderDate?: string; // New: Specific date for notification
}

export interface FixedAsset {
  id: string;
  name: string;
  value: number;
}

export interface User {
  phone: string;
  storeName: string;
  ownerName: string;
  language: 'English' | 'Hindi' | string;
  isLoggedIn: boolean;
  onboardingStep: 'LANGUAGE' | 'NAME' | 'STORE' | 'INVENTORY' | 'FINANCIAL_SETUP' | 'COMPLETE';
}

export enum AppScreen {
  DASHBOARD = 'DASHBOARD',
  INVENTORY = 'INVENTORY',
  SOLD = 'SOLD',
  REPORTS = 'REPORTS',
  BAKI = 'BAKI',
  INSIGHTS = 'INSIGHTS',
  SMART_INPUT = 'SMART_INPUT',
  FINANCIAL_STATEMENT = 'FINANCIAL_STATEMENT'
}
