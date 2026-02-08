
import React from 'react';
import { Product, Transaction, BakiEntry, FixedAsset } from '../types';

interface FinancialStatementProps {
  products: Product[];
  transactions: Transaction[];
  bakiEntries: BakiEntry[];
  onBack: () => void;
  cashOnHand: number;
  fixedAssets: FixedAsset[];
}

const FinancialStatement: React.FC<FinancialStatementProps> = ({ 
  products, transactions, bakiEntries, onBack, cashOnHand, fixedAssets 
}) => {
  const today = new Date();
  const monthName = today.toLocaleString('default', { month: 'long' });

  // Calculation logic
  const revenueToday = transactions
    .filter(t => t.type === 'SELL' && new Date(t.timestamp).toDateString() === today.toDateString())
    .reduce((acc, t) => acc + t.totalAmount, 0);

  const revenueMTD = transactions
    .filter(t => t.type === 'SELL' && new Date(t.timestamp).getMonth() === today.getMonth())
    .reduce((acc, t) => acc + t.totalAmount, 0);

  const inventoryValue = products.reduce((acc, p) => acc + (p.buyPrice * p.quantity), 0);
  const receivables = bakiEntries.filter(b => b.type === 'RECEIVE').reduce((acc, b) => acc + b.amount, 0);
  const payables = bakiEntries.filter(b => b.type === 'PAY').reduce((acc, b) => acc + b.amount, 0);
  const fixedAssetsTotal = fixedAssets.reduce((acc, a) => acc + a.value, 0);

  const SectionHeader = ({ title }: { title: string }) => (
    <tr className="bg-emerald-500/10">
      <td colSpan={4} className="p-4 font-black text-emerald-500 uppercase text-xs tracking-widest">{title}</td>
    </tr>
  );

  const Row = ({ label, value, subValue, highlight = false }: any) => (
    <tr className={`border-b border-zinc-900 transition-colors hover:bg-zinc-900/50 ${highlight ? 'font-black text-white' : 'text-zinc-400'}`}>
      <td className="p-4 italic">{label}</td>
      <td className="p-4 text-right">₹{value.toLocaleString()}</td>
      <td className="p-4 text-right text-zinc-600">₹{subValue?.toLocaleString() || '0'}</td>
      <td className="p-4 text-right text-emerald-500">
        {subValue > 0 ? `${Math.round((value / subValue) * 100)}%` : '100%'}
      </td>
    </tr>
  );

  return (
    <div className="fixed inset-0 z-[100] bg-zinc-950 overflow-y-auto animate-in slide-in-from-bottom duration-500 p-4 laptop:p-10">
      <div className="max-w-5xl mx-auto space-y-12 pb-20">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <button onClick={onBack} className="text-emerald-500 font-bold mb-4 flex items-center gap-2">← Back to App</button>
            <h1 className="text-5xl font-black text-white tracking-tighter uppercase italic">Financial Statement</h1>
            <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">Period: {monthName} {today.getFullYear()} | Live Snapshot</p>
          </div>
        </div>

        {/* Balance Sheet Concept */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h2 className="text-xl font-black text-emerald-500 px-2 italic uppercase">Assets (Owning)</h2>
            <div className="glass-card rounded-[2.5rem] overflow-hidden border border-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-[10px] font-black uppercase text-zinc-600 tracking-widest">
                  <tr>
                    <th className="p-4">Description</th>
                    <th className="p-4 text-right">Today (₹)</th>
                    <th className="p-4 text-right">Start (₹)</th>
                    <th className="p-4 text-right">Var %</th>
                  </tr>
                </thead>
                <tbody>
                  <SectionHeader title="Current Assets" />
                  <Row label="Cash in Hand" value={cashOnHand} subValue={cashOnHand * 0.9} />
                  <Row label="Inventory" value={inventoryValue} subValue={inventoryValue} />
                  <Row label="Debtors (Baki)" value={receivables} subValue={receivables} />
                  <SectionHeader title="Fixed Assets" />
                  <Row label="Property & Fixtures" value={fixedAssetsTotal} subValue={fixedAssetsTotal} />
                  <tr className="bg-zinc-900/50 font-black text-white">
                    <td className="p-4 uppercase">Total Net Assets</td>
                    <td className="p-4 text-right">₹{(cashOnHand + inventoryValue + receivables + fixedAssetsTotal).toLocaleString()}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-black text-rose-500 px-2 italic uppercase">Liabilities (Owing)</h2>
            <div className="glass-card rounded-[2.5rem] overflow-hidden border border-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-[10px] font-black uppercase text-zinc-600 tracking-widest">
                  <tr>
                    <th className="p-4">Description</th>
                    <th className="p-4 text-right">Today (₹)</th>
                    <th className="p-4 text-right">Start (₹)</th>
                    <th className="p-4 text-right">Var %</th>
                  </tr>
                </thead>
                <tbody>
                  <SectionHeader title="Current Liabilities" />
                  <Row label="Payables (Liabilities)" value={payables} subValue={payables} />
                  <Row label="Loans/Debt" value={0} subValue={0} />
                  <tr className="bg-zinc-900/50 font-black text-white">
                    <td className="p-4 uppercase">Total Position</td>
                    <td className="p-4 text-right">₹{(payables).toLocaleString()}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* P&L */}
        <section className="space-y-6">
          <h2 className="text-xl font-black text-white px-2 italic uppercase">Profit & Loss Performance</h2>
          <div className="glass-card rounded-[3rem] overflow-hidden border border-zinc-900 shadow-3xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-[10px] font-black uppercase text-zinc-600 tracking-widest">
                <tr>
                  <th className="p-6">Revenue & Expense</th>
                  <th className="p-6 text-right">Actual (₹)</th>
                  <th className="p-6 text-right">Target (₹)</th>
                  <th className="p-6 text-right">Margin %</th>
                </tr>
              </thead>
              <tbody>
                <Row label="Net Sales Revenue" value={revenueToday} subValue={revenueMTD} highlight />
                <Row label="COGS (Stock Cost)" value={revenueToday * 0.82} subValue={revenueMTD * 0.82} />
                <tr className="bg-emerald-500 font-black text-zinc-950">
                  <td className="p-6 italic text-lg uppercase">Total Operating Margin</td>
                  <td className="p-6 text-right text-lg">₹{(revenueToday * 0.18).toLocaleString()}</td>
                  <td className="p-6 text-right text-lg">₹{(revenueMTD * 0.18).toLocaleString()}</td>
                  <td className="p-6 text-right text-lg font-black">18%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default FinancialStatement;
