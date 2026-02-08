
import React, { useState, useEffect } from 'react';
import { getMarketTrends, findNearbyMarkets, getDetailedBusinessSuggestions } from '../services/geminiService';
import { Product, Transaction } from '../types';

const Insights: React.FC = () => {
  const [marketTrends, setMarketTrends] = useState<string>("");
  const [strategyResult, setStrategyResult] = useState<string>("");
  const [nearbyResults, setNearbyResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [strategyLoading, setStrategyLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchInsights = async () => {
    setLoading(true);
    setError("");
    try {
      const trendsRes = await getMarketTrends("current price of wholesale sugar, rice, and oil in India today");
      setMarketTrends(trendsRes.text || "No trends found.");

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const { latitude, longitude } = pos.coords;
          const mapsRes = await findNearbyMarkets("wholesale grocery markets and distributors", { lat: latitude, lng: longitude });
          const chunks = mapsRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
          setNearbyResults(chunks.map((c: any) => ({
            title: c.maps?.title || c.web?.title || "Nearby Business",
            uri: c.maps?.uri || c.web?.uri || "#"
          })));
        });
      }
    } catch (e) {
      console.error(e);
      setError("Failed to load insights.");
    } finally {
      setLoading(false);
    }
  };

  const generateStrategy = async () => {
    setStrategyLoading(true);
    try {
      // Fix: Syncing with App.tsx storage version v3
      const saved = localStorage.getItem('e_sahayak_fin_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        const products = (parsed.products || []) as Product[];
        const transactions = (parsed.transactions || []) as Transaction[];
        
        const response = await getDetailedBusinessSuggestions(products, transactions);
        setStrategyResult(response.text || "Bhai, strategy nahi ban payi. Try again.");
      } else {
        alert("Dukan ka data nahi mila. Pehle inventory add karein.");
      }
    } catch (e) {
      console.error(e);
      alert("AI Suggestion failed. Check internet.");
    } finally {
      setStrategyLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const formatStrategyText = (text: string) => {
    // Basic markdown-like parsing for the specifically requested emojis
    return text.split('\n').map((line, i) => {
      const isHeader = line.startsWith('📊') || line.startsWith('🟢') || line.startsWith('🟡') || line.startsWith('🔴') || line.startsWith('🌦') || line.startsWith('🎯');
      return (
        <p key={i} className={`${isHeader ? 'font-black text-xl mt-6 mb-2 text-white' : 'text-zinc-400 font-bold ml-4 mb-1 italic'} leading-relaxed`}>
          {line}
        </p>
      );
    });
  };

  return (
    <div className="p-6 space-y-8 animate-in slide-in-from-right duration-500 pb-40">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Market Intel</h2>
        <button onClick={fetchInsights} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl text-xl hover:border-emerald-500 transition-all shadow-xl">🔄</button>
      </div>

      {/* Hero Suggestion Button */}
      <section className="relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-transparent to-emerald-500/10 rounded-[4rem] blur-3xl group-hover:opacity-100 opacity-50 transition-opacity"></div>
        <div className="relative bg-zinc-900 border border-emerald-500/30 p-10 rounded-[4rem] space-y-8 shadow-3xl">
          <div className="flex flex-col laptop:flex-row laptop:items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">eSahayak Smart Strategy</h3>
              <p className="text-emerald-500 font-black uppercase text-[10px] tracking-[0.3em]">Powered by Gemini Intelligence</p>
            </div>
            <button 
              onClick={generateStrategy}
              disabled={strategyLoading}
              className="px-10 py-6 bg-emerald-500 text-zinc-950 font-black rounded-3xl text-xl uppercase tracking-tighter shadow-[0_20px_40px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center space-x-3"
            >
              {strategyLoading ? <div className="w-6 h-6 border-4 border-zinc-950 border-t-transparent rounded-full animate-spin"></div> : <span>✨ Generate Suggestions</span>}
            </button>
          </div>

          {strategyResult && (
            <div className="bg-black/40 border border-zinc-800 p-8 rounded-[3rem] animate-in fade-in zoom-in duration-500">
              {formatStrategyText(strategyResult)}
            </div>
          )}
        </div>
      </section>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
           <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
           <p className="text-zinc-500 font-black uppercase text-[10px] tracking-[0.2em]">Syncing Market Data...</p>
        </div>
      ) : (
        <>
          <section className="bg-zinc-900 p-8 rounded-[3.5rem] border border-zinc-800 space-y-4 shadow-xl">
            <h3 className="text-emerald-500 font-black uppercase text-xs tracking-widest flex items-center space-x-2">
              <span>📈</span><span>Real-time Bazaar Updates</span>
            </h3>
            <div className="text-zinc-300 font-bold leading-relaxed whitespace-pre-wrap italic bg-black/20 p-6 rounded-3xl border border-zinc-800/50">
              {marketTrends}
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-zinc-500 font-black uppercase text-xs tracking-widest pl-6">Suppliers & Wholesale Markets Near You</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {nearbyResults.length > 0 ? nearbyResults.map((res, i) => (
                <a key={i} href={res.uri} target="_blank" rel="noreferrer" className="bg-zinc-900 p-8 rounded-[2.5rem] border border-zinc-800 flex items-center justify-between group hover:border-emerald-500 transition-all shadow-xl">
                  <div className="flex items-center space-x-5">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 text-xl">📍</div>
                    <span className="font-black text-zinc-300 group-hover:text-white transition-all italic text-lg">{res.title}</span>
                  </div>
                  <span className="text-zinc-700 group-hover:text-emerald-500 text-2xl">→</span>
                </a>
              )) : (
                <p className="text-zinc-600 italic px-6 text-sm">No local wholesale data found for your current location.</p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Insights;
