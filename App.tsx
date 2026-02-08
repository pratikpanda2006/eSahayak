
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Reports from './components/Reports';
import Assistant from './components/Assistant';
import VoiceOverlay from './components/VoiceOverlay';
import SmartConsole from './components/SmartConsole';
import ImageScanner from './components/ImageScanner';
import Logo from './components/Logo';
import { parseSmartUpdate, analyzeBusinessImage } from './services/geminiService';
import { AppScreen, Product, Transaction, User, BakiEntry } from './types';

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>(AppScreen.DASHBOARD);
  const [user, setUser] = useState<User>({
    phone: '', storeName: '', ownerName: '', language: 'English', isLoggedIn: false, onboardingStep: 'LANGUAGE'
  });
  
  const [cashOnHand, setCashOnHand] = useState<number>(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bakiEntries, setBakiEntries] = useState<BakiEntry[]>([]);
  
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [showSmartConsole, setShowSmartConsole] = useState(false);
  const [showImageScanner, setShowImageScanner] = useState(false);
  const [isProcessingConsole, setIsProcessingConsole] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddBakiModal, setShowAddBakiModal] = useState(false);
  const [showManualSaleModal, setShowManualSaleModal] = useState(false);

  // Editing States
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editingBaki, setEditingBaki] = useState<BakiEntry | null>(null);

  // Form States
  const [newBaki, setNewBaki] = useState<Partial<BakiEntry>>({
    name: '', amount: 0, type: 'RECEIVE', 
    date: new Date().toISOString().split('T')[0], 
    reminderTime: '09:00',
    reminderDate: new Date().toISOString().split('T')[0]
  });
  const [newProd, setNewProd] = useState<Partial<Product>>({
    name: '', buyPrice: 0, sellPrice: 0, quantity: 0, lowStockThreshold: 5
  });
  const [newSale, setNewSale] = useState<Partial<Transaction>>({
    productName: '', quantity: 0, pricePerUnit: 0
  });

  // Load Data
  useEffect(() => {
    const saved = localStorage.getItem('e_sahayak_fin_v3');
    if (saved) {
      const parsed = JSON.parse(saved);
      setUser(parsed.user);
      setProducts(parsed.products || []);
      setTransactions(parsed.transactions || []);
      setBakiEntries(parsed.bakiEntries || []);
      setCashOnHand(parsed.cashOnHand || 0);
    }
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('e_sahayak_fin_v3', JSON.stringify({ 
      user, products, transactions, bakiEntries, cashOnHand
    }));
  }, [user, products, transactions, bakiEntries, cashOnHand]);

  // --- NOTIFICATION & LOW STOCK LOGIC ---
  const lastNotificationRef = useRef<number>(0);

  const checkAndNotifyLowStock = useCallback(() => {
    const lowStockItems = products.filter(p => p.quantity <= p.lowStockThreshold);
    if (lowStockItems.length === 0) return;

    if ("Notification" in window && Notification.permission === "granted") {
      const names = lowStockItems.map(p => p.name).join(", ");
      new Notification("⚠️ eSahayak: Low Stock Alert", {
        body: `Items needing refill: ${names}. Check your stock ledger now!`,
        icon: "/favicon.ico"
      });
    }
    
    lastNotificationRef.current = Date.now();
  }, [products]);

  useEffect(() => {
    if (user.isLoggedIn && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, [user.isLoggedIn]);

  useEffect(() => {
    if (!user.isLoggedIn) return;
    checkAndNotifyLowStock();
    const interval = setInterval(() => {
      checkAndNotifyLowStock();
    }, 5 * 60 * 1000); 
    return () => clearInterval(interval);
  }, [user.isLoggedIn, checkAndNotifyLowStock]);

  // --- DELETE LOGIC ---
  const handleDeleteProduct = (productId: string) => {
    if (!window.confirm("Bhai, kya aap sach mein ye stock aur iski saari sales delete karna chahte hain?")) return;
    
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Refund the cost of remaining items to cash (Undoing the purchase)
    const refundAmount = product.quantity * product.buyPrice;
    
    setProducts(products.filter(p => p.id !== productId));
    setTransactions(transactions.filter(t => t.productId !== productId));
    setCashOnHand(prev => prev + refundAmount);
  };

  const handleDeleteTransaction = (txId: string) => {
    if (!window.confirm("Delete this sale record and restore stock?")) return;
    
    const tx = transactions.find(t => t.id === txId);
    if (!tx) return;

    const prodIdx = products.findIndex(p => p.id === tx.productId || p.name === tx.productName);
    if (prodIdx !== -1) {
      const updatedProducts = [...products];
      updatedProducts[prodIdx] = {
        ...updatedProducts[prodIdx],
        quantity: updatedProducts[prodIdx].quantity + tx.quantity,
        soldCount: Math.max(0, (updatedProducts[prodIdx].soldCount || 0) - tx.quantity)
      };
      setProducts(updatedProducts);
    }

    setTransactions(transactions.filter(t => t.id !== txId));
    setCashOnHand(prev => prev - tx.totalAmount);
  };

  const processData = (data: any, allowNewItemsOnSale: boolean = false): string => {
    let feedback = "Updated.";
    let localCashChange = 0;
    const localNewTransactions: Transaction[] = [];
    const localNewBakiEntries: BakiEntry[] = [];
    
    let localUpdatedProducts = [...products];

    const findProductIndex = (name: string, prods: Product[]) => {
      const search = name.toLowerCase().trim();
      let idx = prods.findIndex(p => p.name.toLowerCase().trim() === search);
      if (idx === -1) {
        idx = prods.findIndex(p => p.name.toLowerCase().trim().includes(search) || search.includes(p.name.toLowerCase().trim()));
      }
      return idx;
    };

    if (data.newProducts) {
      data.newProducts.forEach((np: any) => {
        const q = Number(np.quantity) || 0;
        const idx = findProductIndex(np.name, localUpdatedProducts);
        if (idx !== -1) {
          const current = localUpdatedProducts[idx];
          const newBuyPrice = np.buyPrice || current.buyPrice;
          localUpdatedProducts[idx] = { 
            ...current, 
            quantity: current.quantity + q,
            buyPrice: newBuyPrice,
            sellPrice: np.sellPrice || current.sellPrice,
            lastUpdated: Date.now()
          };
          localCashChange -= newBuyPrice * q;
        } else {
          localUpdatedProducts.push({ 
            id: Math.random().toString(36).substr(2, 9), 
            name: np.name?.trim() || "New Item", 
            buyPrice: np.buyPrice || 0, 
            sellPrice: np.sellPrice || 0, 
            quantity: q, 
            unit: 'unit', 
            lowStockThreshold: 5, 
            soldCount: 0, 
            lastUpdated: Date.now(), 
            isDraft: false 
          });
          localCashChange -= (np.buyPrice || 0) * q;
        }
      });
    }

    if (data.sales) {
      data.sales.forEach((s: any) => {
        const q = Number(s.quantity) || 0;
        let pIdx = findProductIndex(s.productName, localUpdatedProducts);
        
        if (pIdx === -1) {
          if (allowNewItemsOnSale) {
            const newProd: Product = {
              id: Math.random().toString(36).substr(2, 9), 
              name: s.productName?.trim().toUpperCase() || "NEW ITEM", 
              buyPrice: 0, 
              sellPrice: s.salePrice || 0, 
              quantity: 0, 
              unit: 'unit', 
              lowStockThreshold: 5, 
              soldCount: 0, 
              lastUpdated: Date.now(), 
              isDraft: true
            };
            localUpdatedProducts.push(newProd);
            pIdx = localUpdatedProducts.length - 1;
          } else {
            feedback = `Item "${s.productName}" not in stock. Skipping sale.`;
            return;
          }
        }

        const product = localUpdatedProducts[pIdx];
        const sellPrice = s.salePrice || product.sellPrice;
        const costPrice = product.buyPrice;
        
        localUpdatedProducts[pIdx] = {
          ...product,
          quantity: product.quantity - q,
          soldCount: (product.soldCount || 0) + q,
          lastUpdated: Date.now()
        };

        const total = sellPrice * q;
        localNewTransactions.push({ 
          id: Math.random().toString(36).substr(2, 9), 
          productId: product.id, 
          productName: product.name, 
          type: 'SELL', 
          quantity: q, 
          pricePerUnit: sellPrice, 
          buyPriceAtSale: costPrice,
          totalAmount: total, 
          timestamp: Date.now() 
        });
        localCashChange += total;
      });
    }

    if (data.debt) {
      data.debt.forEach((d: any) => {
        localNewBakiEntries.push({ 
          id: Math.random().toString(36).substr(2, 9), 
          timestamp: Date.now(), 
          name: d.name, 
          amount: Number(d.amount) || 0, 
          type: d.type || 'RECEIVE', 
          date: new Date().toISOString().split('T')[0], 
          reminderDate: new Date().toISOString().split('T')[0] 
        });
      });
    }

    setProducts(localUpdatedProducts);
    setTransactions([...transactions, ...localNewTransactions]);
    setBakiEntries([...bakiEntries, ...localNewBakiEntries]);
    setCashOnHand(cashOnHand + localCashChange);

    return feedback;
  };

  const handleSmartConsoleProcess = async (text: string) => {
    setIsProcessingConsole(true);
    try {
      const names = products.map(p => p.name);
      const res = await parseSmartUpdate(text, names);
      const args = res.functionCalls?.[0]?.args;
      if (args) {
        const result = processData(args, true);
        if (result !== "Updated.") alert(result);
        setShowSmartConsole(false);
      } else {
        alert("Bhai, updates samajh nahi aaye. Clean text type karein.");
      }
    } catch (e) {
      console.error(e);
      alert("AI Processing failed.");
    } finally {
      setIsProcessingConsole(false);
    }
  };

  const handleAnalyzeImage = async (base64: string, mimeType: string) => {
    setIsProcessingImage(true);
    try {
      const names = products.map(p => p.name);
      const res = await analyzeBusinessImage(base64, mimeType, names);
      const args = res.functionCalls?.[0]?.args;
      if (args) {
        const result = processData(args, true);
        if (result !== "Updated.") alert(result);
        setShowImageScanner(false);
      } else {
        alert("Photo se data nahi mil pa raha hai. Click clearer photo.");
      }
    } catch (e) {
      console.error(e);
      alert("Image processing failed.");
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleAddProduct = () => {
    if (!newProd.name) return;
    if (editingProduct) {
      setProducts(products.map(p => p.id === editingProduct.id ? { ...p, ...newProd, lastUpdated: Date.now() } as Product : p));
      setEditingProduct(null);
    } else {
      const product: Product = { 
        id: Math.random().toString(36).substr(2, 9), 
        name: newProd.name!, 
        buyPrice: Number(newProd.buyPrice) || 0, 
        sellPrice: Number(newProd.sellPrice) || 0, 
        quantity: Number(newProd.quantity) || 0, 
        unit: 'unit', 
        lowStockThreshold: Number(newProd.lowStockThreshold) || 5, 
        soldCount: 0, 
        lastUpdated: Date.now(), 
        isDraft: false 
      };
      setProducts([...products, product]);
    }
    setShowAddProductModal(false);
    setNewProd({ name: '', buyPrice: 0, sellPrice: 0, quantity: 0, lowStockThreshold: 5 });
  };

  const handleAddSale = () => {
    if (!newSale.productName || !newSale.quantity) return;
    processData({ sales: [newSale] }, false);
    setShowManualSaleModal(false);
    setNewSale({ productName: '', quantity: 0, pricePerUnit: 0 });
  };

  const handleProductSelect = (pName: string) => {
    const p = products.find(prod => prod.name === pName);
    if (p) {
      setNewSale({ ...newSale, productName: p.name, pricePerUnit: p.sellPrice });
    }
  };

  const handleAddBaki = () => {
    if (!newBaki.name) return;
    if (editingBaki) {
      setBakiEntries(bakiEntries.map(b => b.id === editingBaki.id ? { ...b, ...newBaki } as BakiEntry : b));
      setEditingBaki(null);
    } else {
      const entry: BakiEntry = {
        id: Math.random().toString(36).substr(2, 9),
        name: newBaki.name!,
        amount: Number(newBaki.amount) || 0,
        type: (newBaki.type || 'RECEIVE') as 'RECEIVE' | 'PAY',
        date: newBaki.date || new Date().toISOString().split('T')[0],
        timestamp: Date.now(),
        reminderDate: newBaki.reminderDate || new Date().toISOString().split('T')[0],
        reminderTime: newBaki.reminderTime || '09:00'
      };
      setBakiEntries([...bakiEntries, entry]);
    }
    setShowAddBakiModal(false);
    setNewBaki({
      name: '', amount: 0, type: 'RECEIVE', 
      date: new Date().toISOString().split('T')[0], 
      reminderTime: '09:00',
      reminderDate: new Date().toISOString().split('T')[0]
    });
  };

  if (!user.isLoggedIn) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center p-8 bg-zinc-950 welcome-gradient">
        <Logo size={150} className="mb-12" />
        <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase mb-12">eSahayak</h1>
        <input autoFocus className="w-full max-w-sm p-6 bg-zinc-900 border border-zinc-800 rounded-3xl text-2xl font-bold text-center outline-none" placeholder={user.onboardingStep === 'STORE' ? "Shop Name?" : "Your Name?"} onKeyDown={(e) => { if (e.key === 'Enter' && e.currentTarget.value) { if (user.onboardingStep !== 'STORE') setUser({...user, ownerName: e.currentTarget.value, onboardingStep: 'STORE'}); else setUser({...user, storeName: e.currentTarget.value, isLoggedIn: true, onboardingStep: 'COMPLETE'}); e.currentTarget.value = ""; } }} />
      </div>
    );
  }

  return (
    <Layout activeScreen={screen} setScreen={setScreen} title={user.storeName}>
      <div className="px-6 py-8 flex flex-col items-center gap-2">
        <Logo size={80} />
        <p className="text-[#10b981] font-black uppercase text-[10px] tracking-widest opacity-60">Store Overview</p>
        <h2 className="text-4xl font-black italic tracking-tighter uppercase text-white">{user.storeName}</h2>
      </div>

      {screen === AppScreen.DASHBOARD && (
        <>
          <Dashboard 
            products={products} 
            transactions={transactions} 
            cashOnHand={cashOnHand} 
            onUpdateSold={() => { setEditingTransaction(null); setNewSale({ productName: '', quantity: 0, pricePerUnit: 0 }); setShowManualSaleModal(true); }} 
            onShowSmartConsole={() => setShowSmartConsole(true)}
          />
          <div className="flex justify-center pb-8">
            <button 
              onClick={() => setShowImageScanner(true)}
              className="bg-zinc-900 border border-zinc-800 text-emerald-400 px-12 py-5 rounded-[2.5rem] font-black text-lg uppercase italic tracking-tighter shadow-xl hover:bg-zinc-800 transition-all flex items-center gap-3"
            >
              <span>Scan Records</span>
              <span className="text-2xl">📸</span>
            </button>
          </div>
        </>
      )}
      
      {screen === AppScreen.INVENTORY && (
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center"><h2 className="text-4xl font-black italic uppercase text-[#10b981] tracking-tighter">STOCK LEDGER</h2><button onClick={() => { setEditingProduct(null); setNewProd({ name: '', buyPrice: 0, sellPrice: 0, quantity: 0, lowStockThreshold: 5 }); setShowAddProductModal(true); }} className="bg-[#10b981] text-zinc-950 px-6 py-3 rounded-xl font-black text-xs uppercase shadow-lg shadow-[#10b981]/20">+ NEW STOCK</button></div>
          <div className="bg-[#121214] border border-zinc-900 rounded-[2.5rem] overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-transparent text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b border-zinc-900/30">
                <tr><th className="px-8 py-6">Item</th><th className="px-4 py-6 text-center">Cost</th><th className="px-4 py-6 text-center">Stock</th><th className="px-8 py-6 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {products.map(p => (
                  <tr key={p.id} className={`hover:bg-white/[0.02] transition-colors ${p.quantity <= p.lowStockThreshold ? 'bg-rose-500/5 animate-pulse' : ''}`}>
                    <td className="px-8 py-7 font-black text-2xl italic text-white uppercase tracking-tighter">
                      {p.name}
                      {p.quantity <= p.lowStockThreshold && <p className="text-[10px] text-rose-500 font-black tracking-widest uppercase">Low Stock!</p>}
                    </td>
                    <td className="px-4 py-7 text-center font-bold text-zinc-500 italic">₹{p.buyPrice}</td>
                    <td className={`px-4 py-7 text-center font-black text-2xl tracking-tighter ${p.quantity <= p.lowStockThreshold ? 'text-rose-500' : 'text-[#10b981]'}`}>{p.quantity}</td>
                    <td className="px-8 py-7 text-right">
                      <div className="flex justify-end gap-3">
                        <button onClick={() => { setEditingProduct(p); setNewProd({ name: p.name, buyPrice: p.buyPrice, sellPrice: p.sellPrice, quantity: p.quantity, lowStockThreshold: p.lowStockThreshold }); setShowAddProductModal(true); }} className="bg-[#1a1a1c] border border-zinc-800 text-[10px] font-black uppercase text-[#10b981] px-6 py-3 rounded-xl hover:bg-zinc-800 transition-all">EDIT</button>
                        <button onClick={() => handleDeleteProduct(p.id)} className="bg-rose-500/10 border border-rose-500/30 text-rose-500 p-3 rounded-xl hover:bg-rose-500 hover:text-white transition-all">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {screen === AppScreen.SOLD && (
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center"><h2 className="text-4xl font-black italic uppercase text-[#10b981] tracking-tighter">SALES REGISTER</h2><button onClick={() => { setEditingTransaction(null); setNewSale({ productName: '', quantity: 0, pricePerUnit: 0 }); setShowManualSaleModal(true); }} className="bg-[#10b981] text-zinc-950 px-6 py-3 rounded-xl font-black text-xs uppercase shadow-lg shadow-[#10b981]/20">+ RECORD SALE</button></div>
          <div className="bg-[#121214] border border-zinc-900 rounded-[2.5rem] overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-transparent text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b border-zinc-900/30">
                <tr><th className="px-8 py-6">Item</th><th className="px-4 py-6 text-center">Qty</th><th className="px-4 py-6 text-center">Amount</th><th className="px-8 py-6 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {[...transactions].reverse().map(t => (
                  <tr key={t.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-8 py-7 font-black text-2xl italic text-white uppercase tracking-tighter">{t.productName}</td>
                    <td className="px-4 py-7 text-center font-bold text-zinc-500 italic">x{t.quantity}</td>
                    <td className="px-4 py-7 text-center font-black text-[#10b981] text-2xl tracking-tighter">₹{t.totalAmount}</td>
                    <td className="px-8 py-7 text-right">
                      <div className="flex justify-end gap-3">
                        <button onClick={() => { setEditingTransaction(t); setNewSale({ productName: t.productName, quantity: t.quantity, pricePerUnit: t.pricePerUnit }); setShowManualSaleModal(true); }} className="bg-[#1a1a1c] border border-zinc-800 text-[10px] font-black uppercase text-[#10b981] px-6 py-3 rounded-xl hover:bg-zinc-800 transition-all">EDIT</button>
                        <button onClick={() => handleDeleteTransaction(t.id)} className="bg-rose-500/10 border border-rose-500/30 text-rose-500 p-3 rounded-xl hover:bg-rose-500 hover:text-white transition-all">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr><td colSpan={4} className="py-20 text-center text-zinc-700 font-black italic uppercase tracking-widest">No sales recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {screen === AppScreen.BAKI && (
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center"><h2 className="text-4xl font-black italic uppercase text-[#10b981] tracking-tighter">DEBT</h2><button onClick={() => { setEditingBaki(null); setNewBaki({ name: '', amount: 0, type: 'RECEIVE', date: new Date().toISOString().split('T')[0], reminderDate: new Date().toISOString().split('T')[0] }); setShowAddBakiModal(true); }} className="bg-[#10b981] text-zinc-950 px-6 py-3 rounded-xl font-black text-xs uppercase shadow-lg shadow-[#10b981]/20">+ ADD ENTRY</button></div>
          <div className="bg-[#121214] border border-zinc-900 rounded-[2.5rem] overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-transparent text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b border-zinc-900/30"><tr><th className="px-8 py-6">Person</th><th className="px-4 py-6 text-right">Amount</th><th className="px-8 py-6 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-zinc-900/50">
                {bakiEntries.map(entry => (
                  <tr key={entry.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-8 py-7 font-black text-2xl italic text-white uppercase tracking-tighter">{entry.name}<p className={`text-[10px] font-black uppercase tracking-widest ${entry.type === 'RECEIVE' ? 'text-emerald-500' : 'text-rose-500'}`}>{entry.type === 'RECEIVE' ? 'Owes You' : 'You Owe'}</p></td>
                    <td className={`px-4 py-7 text-right font-black text-3xl tracking-tighter ${entry.type === 'RECEIVE' ? 'text-emerald-500' : 'text-rose-500'}`}>₹{entry.amount}</td>
                    <td className="px-8 py-7 text-right">
                       <button onClick={() => { setEditingBaki(entry); setNewBaki(entry); setShowAddBakiModal(true); }} className="text-zinc-500 hover:text-white mr-4">✎</button>
                       <button onClick={() => setBakiEntries(bakiEntries.filter(b => b.id !== entry.id))} className="grayscale hover:grayscale-0">🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {screen === AppScreen.INSIGHTS && <Assistant products={products} transactions={transactions} storeName={user.storeName} ownerName={user.ownerName} onNavigate={setScreen} />}
      {screen === AppScreen.REPORTS && <Reports products={products} transactions={transactions} bakiEntries={bakiEntries} onShowFullStatement={() => {}} />}

      {/* MODALS */}
      {showSmartConsole && (
        <SmartConsole 
          onClose={() => setShowSmartConsole(false)} 
          onProcess={handleSmartConsoleProcess} 
          loading={isProcessingConsole}
        />
      )}

      {showImageScanner && (
        <ImageScanner 
          onClose={() => setShowImageScanner(false)} 
          onAnalyze={handleAnalyzeImage} 
          loading={isProcessingImage}
        />
      )}

      {showManualSaleModal && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6">
          <div className="bg-[#111111] w-full max-w-lg rounded-[3.5rem] p-10 space-y-10 text-center shadow-4xl border border-zinc-900/50">
            <h3 className="text-5xl font-black text-[#10b981] italic uppercase tracking-tighter">RECORD SALE</h3>
            <div className="space-y-6">
              <div className="relative">
                <select 
                  className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl appearance-none cursor-pointer"
                  value={newSale.productName}
                  onChange={e => handleProductSelect(e.target.value)}
                >
                  <option value="" disabled className="text-zinc-800">ITEM NAME</option>
                  {products.map(p => (
                    <option key={p.id} value={p.name} className="bg-zinc-900 text-lg">
                      {p.name.toUpperCase()} ({p.quantity} In Stock)
                    </option>
                  ))}
                </select>
                <div className="absolute right-10 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-700">▼</div>
              </div>
              
              <input 
                type="number" 
                className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" 
                placeholder="QTY" 
                value={newSale.quantity || ''} 
                onChange={e => setNewSale({...newSale, quantity: Number(e.target.value)})} 
              />
              <input 
                type="number" 
                className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" 
                placeholder="UNIT PRICE" 
                value={newSale.pricePerUnit || ''} 
                onChange={e => setNewSale({...newSale, pricePerUnit: Number(e.target.value)})} 
              />
            </div>
            <div className="flex gap-5">
              <button onClick={() => setShowManualSaleModal(false)} className="flex-1 bg-[#1c1c1e] py-7 rounded-[3rem] font-black text-xs text-white uppercase hover:bg-zinc-800 transition-colors">CANCEL</button>
              <button onClick={handleAddSale} className="flex-[1.5] bg-[#10b981] py-7 rounded-[3rem] font-black text-xs text-zinc-950 uppercase hover:bg-[#34d399] transition-colors">SAVE</button>
            </div>
          </div>
        </div>
      )}

      {showAddProductModal && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6">
          <div className="bg-[#111111] w-full max-sm rounded-[3.5rem] p-10 space-y-10 text-center shadow-4xl border border-zinc-900/50">
            <h3 className="text-5xl font-black text-[#10b981] italic uppercase tracking-tighter">{editingProduct ? "EDIT STOCK" : "NEW STOCK"}</h3>
            <div className="space-y-6">
              <input type="text" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" placeholder="ITEM NAME" value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-2xl placeholder:text-zinc-800" placeholder="BUY" value={newProd.buyPrice || ''} onChange={e => setNewProd({...newProd, buyPrice: Number(e.target.value)})} />
                <input type="number" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-2xl placeholder:text-zinc-800" placeholder="SELL" value={newProd.sellPrice || ''} onChange={e => setNewProd({...newProd, sellPrice: Number(e.target.value)})} />
              </div>
              <input type="number" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" placeholder="QTY" value={newProd.quantity || ''} onChange={e => setNewProd({...newProd, quantity: Number(e.target.value)})} />
              <input type="number" className="w-full bg-[#161618] p-6 rounded-[2.5rem] text-center font-black outline-none text-[#10b981] italic text-xl" placeholder="NOTIFY BELOW" value={newProd.lowStockThreshold || ''} onChange={e => setNewProd({...newProd, lowStockThreshold: Number(e.target.value)})} />
            </div>
            <div className="flex gap-5"><button onClick={() => setShowAddProductModal(false)} className="flex-1 bg-[#1c1c1e] py-7 rounded-[3rem] font-black text-xs text-white uppercase">CANCEL</button><button onClick={handleAddProduct} className="flex-[1.5] bg-[#10b981] py-7 rounded-[3rem] font-black text-xs text-zinc-950 uppercase">SAVE</button></div>
          </div>
        </div>
      )}

      {showAddBakiModal && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6">
          <div className="bg-[#111111] w-full max-sm rounded-[3.5rem] p-10 space-y-10 text-center shadow-4xl border border-zinc-900/50">
            <h3 className="text-5xl font-black text-[#10b981] italic uppercase tracking-tighter">{editingBaki ? "EDIT DEBT" : "ADD DEBT"}</h3>
            <div className="space-y-6">
              <input type="text" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" placeholder="NAME" value={newBaki.name} onChange={e => setNewBaki({...newBaki, name: e.target.value})} />
              <input type="number" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl placeholder:text-zinc-800" placeholder="AMOUNT" value={newBaki.amount || ''} onChange={e => setNewBaki({...newBaki, amount: Number(e.target.value)})} />
              <div className="flex gap-4">
                 <button onClick={() => setNewBaki({...newBaki, type: 'RECEIVE'})} className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest ${newBaki.type === 'RECEIVE' ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-500'}`}>You Get</button>
                 <button onClick={() => setNewBaki({...newBaki, type: 'PAY'})} className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest ${newBaki.type === 'PAY' ? 'bg-rose-500 text-zinc-950' : 'bg-zinc-800 text-zinc-500'}`}>You Pay</button>
              </div>
              <input type="date" className="w-full bg-[#1c1c1e] p-8 rounded-[3rem] text-center font-black outline-none text-white italic text-3xl" value={newBaki.reminderDate} onChange={e => setNewBaki({...newBaki, reminderDate: e.target.value})} />
            </div>
            <div className="flex gap-5"><button onClick={() => setShowAddBakiModal(false)} className="flex-1 bg-[#1c1c1e] py-7 rounded-[3rem] font-black text-xs text-white uppercase">CANCEL</button><button onClick={handleAddBaki} className="flex-[1.5] bg-[#10b981] py-7 rounded-[3rem] font-black text-xs text-zinc-950 uppercase">SAVE</button></div>
          </div>
        </div>
      )}

      {/* Voice Assistant Trigger */}
      <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[100]"><button onClick={() => setIsProcessingVoice(true)} className="w-24 h-24 bg-[#10b981] text-zinc-950 rounded-full flex items-center justify-center shadow-[0_0_60px_rgba(16,185,129,0.5)] border-8 border-zinc-950 active:scale-90 transition-all hover:bg-emerald-400"><span className="text-5xl">🎙️</span></button></div>
      {isProcessingVoice && <VoiceOverlay existingProducts={products.map(p => p.name)} onClose={() => setIsProcessingVoice(false)} onToolCall={async (name, args) => { if (name === 'recordMultipleActions') { return processData(args, false); } return "Processing..."; }} storeData={{ name: user.storeName, products, transactions }} />}
    </Layout>
  );
};

export default App;
