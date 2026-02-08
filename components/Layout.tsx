
import React from 'react';
import { AppScreen } from '../types';
import Logo from './Logo';

interface LayoutProps {
  children: React.ReactNode;
  activeScreen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  title: string;
}

const Layout: React.FC<LayoutProps> = ({ children, activeScreen, setScreen, title }) => {
  const navItems = [
    { id: AppScreen.DASHBOARD, label: 'Home', icon: '🏠' },
    { id: AppScreen.INVENTORY, label: 'Stock', icon: '📦' },
    { id: AppScreen.SOLD, label: 'Sales', icon: '🧾' },
    { id: AppScreen.REPORTS, label: 'Reports', icon: '📊' },
    { id: AppScreen.BAKI, label: 'Debt', icon: '💰' },
    { id: AppScreen.INSIGHTS, label: 'AI Helper', icon: '💡' },
  ];

  return (
    <div className="flex flex-col h-screen laptop:max-w-6xl laptop:mx-auto bg-zinc-950 text-white overflow-hidden shadow-2xl relative">
      {/* Sidebar for Laptop */}
      <div className="hidden laptop:flex absolute left-0 top-0 bottom-0 w-64 bg-zinc-900 border-r border-zinc-800 flex-col py-10 px-6 space-y-12">
        <Logo showText size={64} className="px-2" />
        <div className="space-y-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={`flex items-center space-x-4 p-4 rounded-3xl w-full font-black text-sm uppercase tracking-widest transition-all ${
                activeScreen === item.id ? 'bg-emerald-500 text-zinc-950 shadow-xl' : 'text-zinc-500 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <span className="text-2xl">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col laptop:ml-64 relative h-full">
        {/* Mobile Header */}
        <header className="laptop:hidden bg-zinc-950/80 backdrop-blur-md border-b border-zinc-900 px-6 py-5 flex items-center justify-between sticky top-0 z-50">
          <Logo size={40} showText />
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-xs font-black text-emerald-500 uppercase tracking-tighter italic">PRO</div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto pb-40 laptop:pb-10 pt-4 scroll-smooth">
          {children}
        </main>

        {/* Mobile Navigation */}
        <nav className="laptop:hidden fixed bottom-0 left-0 right-0 bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-900 flex justify-around py-6 z-50">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={`flex flex-col items-center space-y-1 transition-all ${
                activeScreen === item.id ? 'text-emerald-400 scale-110 font-black' : 'text-zinc-600'
              }`}
            >
              <span className="text-3xl">{item.icon}</span>
              <span className="text-[8px] font-black uppercase tracking-tighter">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};

export default Layout;
