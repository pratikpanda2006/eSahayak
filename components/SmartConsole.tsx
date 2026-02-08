
import React, { useState } from 'react';

interface SmartConsoleProps {
  onClose: () => void;
  onProcess: (text: string) => void;
  loading?: boolean;
}

const SmartConsole: React.FC<SmartConsoleProps> = ({ onClose, onProcess, loading }) => {
  const [text, setText] = useState("");

  return (
    <div className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
      <div className="bg-[#121214] w-full max-w-lg rounded-[3rem] p-10 space-y-8 relative border border-zinc-800 shadow-4xl">
        <button 
          onClick={onClose} 
          className="absolute top-8 right-8 text-zinc-600 hover:text-white transition-colors"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="space-y-2">
          <h2 className="text-4xl font-black text-[#10b981] italic uppercase tracking-tighter">
            SMART CONSOLE
          </h2>
          <p className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em]">
            TYPE YOUR BUSINESS UPDATES BELOW
          </p>
        </div>

        <div className="relative group">
          <textarea
            autoFocus
            className="w-full bg-[#1c1c1e] rounded-[2.5rem] p-10 min-h-[300px] text-zinc-300 font-bold italic text-2xl placeholder:text-zinc-800 outline-none border border-transparent focus:border-zinc-700 transition-all resize-none shadow-inner"
            placeholder="e.g. Bought 50kg Sugar at 40 sell for 45. Sold 2kg Wheat for 55. Ramesh owes me 200..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="absolute bottom-6 right-6 opacity-20 group-hover:opacity-100 transition-opacity">
            <svg className="w-4 h-4 text-zinc-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
            </svg>
          </div>
        </div>

        <div className="bg-black/40 border border-zinc-900 rounded-[2rem] p-8 space-y-4">
           <p className="text-[9px] font-black text-zinc-700 uppercase tracking-[0.4em]">COPIABLE FORMAT GUIDE:</p>
           <ul className="text-zinc-500 font-bold text-xs space-y-2 italic">
             <li>- BUY [Item] [Qty] [Cost] SELL [MRP]</li>
             <li>- SOLD [Item] [Qty] [Price]</li>
             <li>- [Name] owes me [Amt]</li>
           </ul>
        </div>

        <button 
          onClick={() => onProcess(text)}
          disabled={!text.trim() || loading}
          className="w-full py-8 bg-[#10b981]/20 hover:bg-[#10b981]/30 text-[#10b981] font-black rounded-[2.5rem] text-2xl uppercase italic tracking-tighter transition-all active:scale-95 disabled:opacity-30 border border-[#10b981]/20 flex items-center justify-center gap-3"
        >
          {loading ? (
            <div className="w-8 h-8 border-4 border-[#10b981] border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
              PROCESS UPDATES <span className="text-3xl text-emerald-400">✨</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default SmartConsole;
