
import React, { useMemo } from 'react';
import { Product, Transaction } from '../types';

interface DashboardProps {
  products: Product[];
  transactions: Transaction[];
  cashOnHand: number;
  onUpdateSold: () => void;
  onShowSmartConsole: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ products, transactions, cashOnHand, onUpdateSold, onShowSmartConsole }) => {
  const stats = useMemo(() => {
    const today = new Date().setHours(0, 0, 0, 0);
    const todayTxs = transactions.filter(t => t.timestamp >= today);
    const sales = todayTxs.filter(t => t.type === 'SELL').reduce((acc, curr) => acc + curr.totalAmount, 0);
    
    const profit = todayTxs.filter(t => t.type === 'SELL').reduce((acc, curr) => {
        const prod = products.find(p => p.name.toLowerCase() === curr.productName.toLowerCase());
        const prodCost = curr.buyPriceAtSale ?? (prod?.buyPrice || 0);
        return acc + (curr.pricePerUnit - prodCost) * curr.quantity;
    }, 0);

    const lowStockItems = products.filter(p => p.quantity <= p.lowStockThreshold);

    return { 
      sales, 
      profit, 
      lowStockCount: lowStockItems.length,
      lowStockItems
    };
  }, [products, transactions]);

  const formattedCash = useMemo(() => {
    const absVal = Math.abs(cashOnHand).toLocaleString();
    return cashOnHand >= 0 ? `₹${absVal}` : `-₹${absVal}`;
  }, [cashOnHand]);

  return (
    <div className="p-4 laptop:p-8 space-y-8 animate-in fade-in duration-500">
      {/* PERSISTENT CRITICAL ALERT BANNER */}
      {stats.lowStockCount > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/30 p-6 rounded-[2rem] flex items-center justify-between animate-pulse">
           <div className="flex items-center gap-4">
              <span className="text-3xl text-rose-500">⚠️</span>
              <div>
                <h4 className="text-rose-500 font-black uppercase italic tracking-tighter text-xl">CRITICAL: {stats.lowStockCount} ITEMS LOW</h4>
                <p className="text-zinc-500 font-bold text-xs">Refill {stats.lowStockItems.slice(0, 2).map(i => i.name).join(", ")} {stats.lowStockCount > 2 ? 'and more' : ''} immediately.</p>
              </div>
           </div>
           <button className="bg-rose-500 text-white px-6 py-2 rounded-full font-black text-[10px] uppercase">FIX NOW</button>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-4 px-2">
        <button 
          onClick={onShowSmartConsole}
          className="bg-zinc-900 border border-zinc-800 text-[#10b981] px-8 py-5 rounded-[2.5rem] font-black text-lg uppercase italic tracking-tighter shadow-xl hover:bg-zinc-800 transition-all flex items-center gap-3"
        >
          <span>SMART UPDATE</span>
          <span className="text-2xl">✨</span>
        </button>
        <button 
          onClick={onUpdateSold}
          className="bg-emerald-500 text-zinc-950 px-10 py-5 rounded-[2.5rem] font-black text-lg uppercase italic tracking-tighter shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
        >
          <span>QUICK SALE</span>
          <span className="text-2xl">⚡</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 laptop:grid-cols-3 gap-6">
        <div className="bg-zinc-900 p-8 rounded-[3rem] border border-zinc-800 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="text-6xl text-white">💰</span>
          </div>
          <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.4em] mb-4">Cash Position</p>
          <p className={`text-5xl font-black tracking-tighter transition-colors ${cashOnHand >= 0 ? 'text-[#10b981]' : 'text-white'}`}>
            {formattedCash}
          </p>
          <p className="mt-4 text-[9px] font-bold text-zinc-700 uppercase tracking-widest italic">
            Total Sales Minus Total Purchases
          </p>
        </div>

        <div className="bg-zinc-900 p-8 rounded-[3rem] border border-zinc-800 shadow-2xl">
          <p className="text-emerald-500/60 text-[10px] font-black uppercase tracking-[0.4em] mb-4">Today's Profit</p>
          <p className={`text-5xl font-black tracking-tighter ${stats.profit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            ₹{stats.profit.toLocaleString()}
          </p>
        </div>

        <div className="bg-zinc-900 p-8 rounded-[3rem] border border-zinc-800 shadow-2xl">
          <p className="text-rose-500/60 text-[10px] font-black uppercase tracking-[0.4em] mb-4">Low Stock</p>
          <p className="text-5xl font-black text-rose-500 tracking-tighter">{stats.lowStockCount}</p>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight uppercase px-4 italic">Recent Activity</h2>
        <div className="bg-zinc-900 rounded-[3rem] border border-zinc-800 overflow-hidden shadow-2xl">
          <table className="w-full text-left">
            <thead className="bg-zinc-800/50 text-[10px] font-black uppercase tracking-widest text-zinc-600">
              <tr>
                <th className="px-8 py-6">Product</th>
                <th className="px-4 py-6 text-center">Volume</th>
                <th className="px-8 py-6 text-right">Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {transactions.slice(-5).reverse().map(t => {
                const prod = products.find(p => p.name.toLowerCase() === t.productName.toLowerCase());
                const prodCost = t.buyPriceAtSale ?? (prod?.buyPrice || 0);
                const itemProfit = (t.pricePerUnit - prodCost) * t.quantity;
                return (
                  <tr key={t.id} className="group hover:bg-white/[0.02]">
                    <td className="px-8 py-6 font-black text-zinc-200 italic text-xl">{t.productName}</td>
                    <td className="px-4 py-6 text-center font-black text-zinc-400">x{t.quantity}</td>
                    <td className="px-8 py-6 text-right">
                       <p className={`font-black text-2xl ${itemProfit < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                         ₹{Math.abs(itemProfit).toLocaleString()}
                       </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
