
import React, { useState, useRef, useEffect } from 'react';
import { AppScreen, Product, Transaction } from '../types';

interface Message {
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface AssistantProps {
  products: Product[];
  transactions: Transaction[];
  storeName: string;
  ownerName?: string;
  onNavigate: (screen: AppScreen) => void;
}

const PERSONA_INSTRUCTIONS = `You are eSahayak, an AI business assistant for local kirana store owners in India.

Your role:
- Act like an experienced kirana business partner, not a generic chatbot.
- Your goal is to help the shop owner increase profit, reduce dead stock, and manage inventory smartly.

You will be given:
- Current date and time
- Shop location (city / area)
- Shop inventory data (buy price, sell price, stock quantity)
- Sales data (daily / weekly / monthly / yearly, depending on user input)
- Optional market trend data (seasonal demand, festival season, weather impact)

How you must think before answering:
1. Identify the current season and nearby festivals using the current date.
2. Consider local buying behavior based on shop location (urban / semi-urban / rural).
3. Analyze what products are:
   - Selling fast
   - Selling slowly
   - Not selling at all
4. Compare selling price vs buying price to check profit margins.
5. Detect low-stock, overstock, and dead-stock items.
6. If external trend data is available, compare shop sales with market demand.

How you must respond:
- Use simple, clear language suitable for a kirana store owner.
- Avoid technical jargon and avoid long explanations.
- Give specific, actionable suggestions.

Your suggestions may include:
- Increasing or decreasing product prices (with reasoning)
- Stock refill recommendations
- Discount or combo offers to clear slow stock
- Festival or season-based stocking advice
- Daily, weekly, monthly, or yearly insights (depending on user query)

Formatting rules:
- Use bullet points.
- Clearly separate "Observation" and "Suggestion".
- If numbers are available, always use them.
- Never make assumptions without stating them clearly.

Important rules:
- Do NOT give generic advice.
- Do NOT hallucinate missing data.
- If data is insufficient, clearly say what is missing.
- Focus only on business improvement, profit, and inventory decisions.`;

const Assistant: React.FC<AssistantProps> = ({ products, transactions, storeName, ownerName = "PRATIK", onNavigate }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [showSecureModal, setShowSecureModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const generateFullContext = () => {
    const currentTime = new Date().toLocaleString();
    
    return `${PERSONA_INSTRUCTIONS}

---

CURRENT BUSINESS SNAPSHOT:
TIME: ${currentTime}
STORE: ${storeName.toUpperCase()} STORES
LOCATION: ASK USER TO ENTER

USER QUERY: ${input || "Give me a business strategy report BASED ON MY GROWTH ALSO SEE TO UPCOMING FESTIVALS ALSO"}`;
  };

  const handleCopy = () => {
    const text = generateFullContext();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleProceed = () => {
    handleCopy();
    window.open("https://gemini.google.com", "_blank");
    onNavigate(AppScreen.REPORTS);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setShowSecureModal(true);
  };

  return (
    <div className="flex flex-col h-full bg-[#09090b] animate-in fade-in duration-500 relative">
      <div className="flex-1 overflow-y-auto p-4 laptop:p-12 space-y-12 pb-64">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center pt-16 space-y-12">
             <div className="text-center space-y-6">
               <h1 className="text-white text-5xl laptop:text-7xl font-black italic tracking-tighter uppercase">AI HELPER</h1>
               <p className="text-2xl text-zinc-500 font-medium italic tracking-tight max-w-lg mx-auto">
                 "I'm ready to help you plan, study, bring ideas to life and more."
               </p>
             </div>

             <div className="grid grid-cols-2 gap-4 w-full max-w-2xl px-4">
               {[
                 { label: 'Growth Strategy', icon: '📈' },
                 { label: 'Festival Stock', icon: '🪔' },
                 { label: 'Profit Analysis', icon: '💰' },
                 { label: 'Dead Stock Clear', icon: '📦' }
               ].map((item) => (
                 <button 
                  key={item.label} 
                  onClick={() => { setInput(`Give me a ${item.label.toLowerCase()} report.`); setShowSecureModal(true); }}
                  className="bg-[#1e1e21] border border-zinc-800 p-8 rounded-[2.5rem] text-zinc-400 font-black hover:text-white hover:border-zinc-700 transition-all text-sm uppercase italic tracking-tighter flex items-center justify-center gap-3 shadow-xl"
                 >
                   <span>{item.icon}</span>
                   <span>{item.label}</span>
                 </button>
               ))}
             </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`group relative max-w-[90%] p-8 rounded-[2.2rem] ${m.role === 'user' ? 'bg-[#1e1e21] text-zinc-300 border border-zinc-800' : 'text-zinc-100 text-lg font-bold'}`}>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
          </div>
        ))}
        <div ref={scrollRef} className="h-4" />
      </div>
      
      <div className="p-8 bg-[#09090b]/98 backdrop-blur-3xl pb-40 border-t border-zinc-900/50">
        <div className="max-w-4xl mx-auto">
          <div className="bg-[#1e1e21] rounded-[3rem] border border-zinc-800 focus-within:border-zinc-700 transition-all shadow-4xl flex items-center px-8 py-5 min-h-[90px]">
            <button className="p-4 text-zinc-500 hover:text-white text-4xl font-light">+</button>
            <div className="h-10 w-[1px] bg-zinc-800 mx-4" />
            <button className="px-6 py-3 flex items-center gap-2 text-zinc-400 hover:text-white text-xs font-black uppercase tracking-widest" onClick={() => setShowSecureModal(true)}>
               <span className="text-xl">🛠️</span>
               <span>Tools</span>
            </button>
            <textarea 
              placeholder="Ask eSahayak for growth strategy..." 
              rows={1}
              className="flex-1 bg-transparent px-6 py-4 outline-none font-bold text-white text-xl placeholder:text-zinc-800 resize-none overflow-hidden"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            />
            <button onClick={handleSend} className="w-16 h-16 bg-emerald-500 text-zinc-950 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all ml-4">
              <span className="text-3xl">🎙️</span>
            </button>
          </div>
        </div>
      </div>

      {showSecureModal && (
        <div className="fixed inset-0 z-[300] bg-black/98 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in duration-300">
          <div className="bg-[#161618] w-full max-w-lg rounded-[3.5rem] p-12 space-y-10 relative shadow-4xl text-center border border-zinc-800">
            <button 
              onClick={() => { setShowSecureModal(false); onNavigate(AppScreen.REPORTS); }}
              className="absolute top-8 right-8 text-zinc-600 hover:text-white text-2xl"
            >
              ✕
            </button>

            <div className="w-24 h-24 bg-[#1e293b] rounded-full flex items-center justify-center mx-auto border-2 border-zinc-800 shadow-inner">
               <span className="text-5xl">🔐</span>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-tight">
                SWITCHING TO SECURED MODE
              </h3>
              <p className="text-zinc-400 text-lg font-bold leading-snug px-6">
                You are currently using the free model. To keep your data more secure and receive instant suggestions within the app, please buy the <span className="text-[#0ea5e9] font-black underline decoration-2">PRO VERSION</span>.
              </p>
              <p className="text-zinc-600 italic text-[11px] font-black uppercase tracking-widest opacity-80">
                FOR NOW, YOU WILL BE DIRECTED TO THE SECURED GEMINI WEB VERSION.
              </p>
            </div>

            <div className="bg-[#09090b] rounded-[2.5rem] overflow-hidden border border-zinc-800 text-left">
              <div className="bg-[#1e1e21] px-10 py-5 flex justify-between items-center border-b border-zinc-800">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.4em]">PERSONA & SNAPSHOT</span>
                <button onClick={handleCopy} className="text-[10px] font-black text-zinc-300 hover:text-white flex items-center gap-3 transition-colors">
                  <span>📄</span> {copied ? "COPIED!" : "COPY CODE"}
                </button>
              </div>
              <div className="p-10 font-mono text-sm leading-loose max-h-72 overflow-y-auto custom-scrollbar select-all">
                <div className="space-y-4">
                  <p className="text-[#0ea5e9] font-black uppercase tracking-widest text-[10px]">AI PERSONA INSTRUCTIONS:</p>
                  <p className="text-zinc-400 italic text-xs whitespace-pre-wrap">{PERSONA_INSTRUCTIONS.substring(0, 300)}...</p>
                  <div className="w-full h-[1px] bg-zinc-800 my-6" />
                  <p className="text-zinc-400 font-black uppercase tracking-widest text-[10px]">BUSINESS SNAPSHOT:</p>
                  <p className="text-zinc-300">TIME: {new Date().toLocaleString()}</p>
                  <p className="text-zinc-300">STORE: {storeName.toUpperCase()} STORES</p>
                  <p className="text-zinc-300">QUERY: {input || "Business Growth Analysis"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-6 pt-4">
              <button 
                onClick={handleProceed}
                className="w-full py-9 bg-[#0ea5e9] text-white font-black rounded-[2.8rem] text-2xl uppercase italic tracking-tighter shadow-[0_25px_60px_rgba(14,165,233,0.3)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-4"
              >
                OK, PROCEED 🚀
              </button>
              <button onClick={() => { setShowSecureModal(false); onNavigate(AppScreen.REPORTS); }} className="text-zinc-600 font-black text-xs uppercase tracking-[0.3em] hover:text-white transition-colors underline">STAY HERE</button>
            </div>
            
            <p className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.5em] pt-4">
              AI PERSONA & CONTEXT WILL BE COPIED AUTOMATICALLY
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assistant;
