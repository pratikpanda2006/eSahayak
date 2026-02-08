
import React, { useMemo } from 'react';
import { Product, Transaction, BakiEntry } from '../types';

interface ReportsProps {
  products: Product[];
  transactions: Transaction[];
  bakiEntries: BakiEntry[];
  onShowFullStatement: () => void;
}

const Reports: React.FC<ReportsProps> = ({ products, transactions, bakiEntries, onShowFullStatement }) => {
  const analysis = useMemo(() => {
    const todayStr = new Date().toDateString();
    
    const productStats = products.map(p => {
      const sales = transactions.filter(t => t.productName.toLowerCase() === p.name.toLowerCase() && t.type === 'SELL');
      const totalUnitsSold = sales.reduce((acc, curr) => acc + curr.quantity, 0);
      const totalRevenueGenerated = sales.reduce((acc, curr) => acc + curr.totalAmount, 0);
      
      const profitGenerated = sales.reduce((acc, s) => {
          const cost = s.buyPriceAtSale ?? p.buyPrice;
          return acc + (s.pricePerUnit - cost) * s.quantity;
      }, 0);

      // Potential Profit = Current Stock * (Sell Price - Buy Price)
      const potentialProfit = p.quantity * (p.sellPrice - p.buyPrice);
      
      return { 
        ...p, 
        totalUnitsSold, 
        totalRevenueGenerated, 
        profitGenerated, 
        potentialProfit 
      };
    }).sort((a, b) => b.profitGenerated - a.profitGenerated);

    const totalProfit = productStats.reduce((acc, p) => acc + p.profitGenerated, 0);
    const totalInventoryValue = products.reduce((acc, p) => acc + (Number(p.buyPrice) * Number(p.quantity)), 0);
    const bakiReceivable = bakiEntries.filter(b => b.type === 'RECEIVE').reduce((acc, b) => acc + Number(b.amount), 0);
    const bakiPayable = bakiEntries.filter(b => b.type === 'PAY').reduce((acc, b) => acc + Number(b.amount), 0);

    const todayTxs = transactions.filter(t => t.type === 'SELL' && new Date(t.timestamp).toDateString() === todayStr);
    const salesByProduct = todayTxs.reduce((acc: any, t) => {
      acc[t.productName] = (acc[t.productName] || 0) + t.totalAmount;
      return acc;
    }, {});

    const sortedSales = Object.entries(salesByProduct)
      .map(([name, value]) => ({ name, value: value as number }))
      .sort((a, b) => b.value - a.value);

    const totalSalesToday = sortedSales.reduce((acc, s) => acc + s.value, 0);

    return { 
      productStats, totalProfit, totalInventoryValue, 
      bakiReceivable, bakiPayable, sortedSales, totalSalesToday 
    };
  }, [products, transactions, bakiEntries]);

  const DonutChart = ({ data, total }: { data: any[], total: number }) => {
    let currentAngle = 0;
    const colors = ['#0ea5e9', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];
    return (
      <div className="relative w-48 h-48 laptop:w-64 laptop:h-64 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          {data.map((item, i) => {
            const percentage = (item.value / total) * 100;
            const angle = (percentage / 100) * 360;
            const x1 = 50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
            const y1 = 50 + 40 * Math.sin((currentAngle * Math.PI) / 180);
            currentAngle += angle;
            const x2 = 50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
            const y2 = 50 + 40 * Math.sin((currentAngle * Math.PI) / 180);
            return (
              <path
                key={i}
                d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${angle > 180 ? 1 : 0} 1 ${x2} ${y2} Z`}
                fill={colors[i % colors.length]}
                className="transition-all hover:opacity-80 cursor-pointer"
              />
            );
          })}
          <circle cx="50" cy="50" r="28" fill="#09090b" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-[8px] font-black uppercase text-zinc-500 tracking-widest">Today</p>
          <p className="text-xl font-black text-white">₹{total.toLocaleString()}</p>
        </div>
      </div>
    );
  };

  const ProfitBarChart = ({ data }: { data: any[] }) => {
    const maxProfit = Math.max(...data.map(d => Math.abs(d.profitGenerated)), 1);
    return (
      <div className="space-y-4">
        {data.slice(0, 6).map((item, i) => {
          const barWidth = (Math.abs(item.profitGenerated) / maxProfit) * 100;
          return (
            <div key={i} className="space-y-1">
              <div className="flex justify-between text-xs font-bold uppercase tracking-tighter">
                <span className="text-zinc-400 truncate max-w-[150px]">{item.name}</span>
                <span className={item.profitGenerated >= 0 ? 'text-sky-500' : 'text-rose-500'}>
                   {item.profitGenerated >= 0 ? '+' : '-'} ₹{Math.abs(item.profitGenerated).toLocaleString()}
                </span>
              </div>
              <div className="h-4 bg-zinc-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${item.profitGenerated >= 0 ? 'bg-sky-500 shadow-[0_0_10px_rgba(14,165,233,0.3)]' : 'bg-rose-500'}`}
                  style={{ width: `${barWidth}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-10 animate-in fade-in pb-48">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-sky-500 rounded-2xl flex items-center justify-center text-3xl shadow-lg shadow-sky-500/20">📈</div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Business Performance</h2>
        </div>
        <button 
          onClick={() => alert("Detailed PDF reports coming soon in Pro Version!")}
          className="bg-zinc-900 border border-zinc-800 text-sky-500 px-8 py-4 rounded-3xl font-black text-xs uppercase shadow-2xl hover:bg-zinc-800 active:scale-95 transition-all flex items-center gap-2"
        >
          <span>Full Financial Export</span>
          <span className="bg-sky-500 text-zinc-950 px-2 py-0.5 rounded-full text-[8px]">PRO</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 laptop:grid-cols-4 gap-6">
        <div className={`p-8 rounded-[3rem] border transition-all shadow-xl ${analysis.totalProfit >= 0 ? 'bg-sky-500/10 border-sky-500/20' : 'bg-rose-500/10 border-rose-500/20'}`}>
           <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${analysis.totalProfit >= 0 ? 'text-sky-500' : 'text-rose-500'}`}>Net Profit (All-Time)</p>
           <p className={`text-4xl font-black ${analysis.totalProfit >= 0 ? 'text-sky-500' : 'text-rose-500'}`}>
             {analysis.totalProfit >= 0 ? '+' : '-'}₹{Math.abs(analysis.totalProfit).toLocaleString()}
           </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] shadow-xl">
           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Inventory Value (Cost)</p>
           <p className="text-4xl font-black text-white">₹{analysis.totalInventoryValue.toLocaleString()}</p>
        </div>
        <div className="bg-sky-500/10 border border-sky-500/20 p-8 rounded-[3rem] shadow-xl">
           <p className="text-[10px] font-black text-sky-500 uppercase tracking-widest mb-2">Money Owed To You</p>
           <p className="text-4xl font-black text-sky-500">₹{analysis.bakiReceivable.toLocaleString()}</p>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/20 p-8 rounded-[3rem] shadow-xl">
           <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">Money You Owe</p>
           <p className="text-4xl font-black text-rose-500">₹{analysis.bakiPayable.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-[4rem] shadow-2xl space-y-8">
          <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Today's Sales Breakdown</h3>
          <div className="flex flex-col laptop:flex-row items-center justify-around gap-8">
            {analysis.totalSalesToday > 0 ? (
              <>
                <DonutChart data={analysis.sortedSales.slice(0, 5)} total={analysis.totalSalesToday} />
                <div className="space-y-4 flex-1 w-full laptop:w-auto">
                  {analysis.sortedSales.slice(0, 5).map((item, i) => (
                    <div key={i} className="flex items-center justify-between group cursor-help">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ['#0ea5e9', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][i % 5] }} />
                        <span className="text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">{item.name}</span>
                      </div>
                      <span className="font-black text-white italic">₹{item.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-20 text-center text-zinc-600 font-bold italic">No sales recorded today.</div>
            )}
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-[4rem] shadow-2xl space-y-8">
          <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Top Profit Producers</h3>
          <div className="py-2">
            {analysis.productStats.length > 0 ? (
              <ProfitBarChart data={analysis.productStats} />
            ) : (
              <div className="py-20 text-center text-zinc-600 font-bold italic">No performance data yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* NEW SECTION: ITEM PERFORMANCE LEDGER BASED ON HAND-DRAWN IMAGE */}
      <section className="space-y-6">
        <h3 className="text-2xl font-black text-white uppercase italic tracking-tight px-4">Item Performance Ledger</h3>
        <div className="bg-zinc-900 border border-zinc-800 rounded-[3rem] overflow-hidden shadow-2xl overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="bg-zinc-800/50 text-[11px] font-black uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
              <tr>
                <th className="px-8 py-8">ITEM</th>
                <th className="px-6 py-8 text-center leading-tight">STOCK<br/>REMAINING</th>
                <th className="px-6 py-8 text-center">MRP</th>
                <th className="px-6 py-8 text-center leading-tight">POTENTIAL<br/>PROFIT</th>
                <th className="px-6 py-8 text-center leading-tight">TOTAL REVENUE<br/>BY THIS ITEM</th>
                <th className="px-8 py-8 text-right leading-tight">TOTAL PROFIT/LOSS<br/>BY THIS ITEM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {analysis.productStats.map((item, idx) => (
                <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
                  <td className="px-8 py-7 font-black text-zinc-200 text-xl italic uppercase tracking-tighter">
                    {item.name}
                  </td>
                  <td className="px-6 py-7 text-center font-black text-zinc-400 text-2xl">
                    {item.quantity}
                  </td>
                  <td className="px-6 py-7 text-center font-bold text-zinc-500 text-lg">
                    ₹{item.sellPrice.toLocaleString()}
                  </td>
                  <td className="px-6 py-7 text-center">
                    <span className="font-black text-[#10b981] text-xl">
                      ₹{item.potentialProfit.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-7 text-center font-black text-zinc-300 text-xl">
                    ₹{item.totalRevenueGenerated.toLocaleString()}
                  </td>
                  <td className="px-8 py-7 text-right">
                    <span className={`font-black text-3xl tracking-tighter ${item.profitGenerated >= 0 ? 'text-sky-500' : 'text-rose-500'}`}>
                      ₹{item.profitGenerated.toLocaleString()}
                    </span>
                  </td>
                </tr>
              ))}
              {analysis.productStats.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-zinc-700 font-black italic uppercase tracking-widest">
                    No item data available for ledger.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Reports;
