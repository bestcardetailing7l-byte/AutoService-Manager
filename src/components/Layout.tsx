import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, Settings, Menu, X, Rocket, BarChart2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/new-sale', label: 'Nova Venda', icon: PlusCircle },
    { href: '/reports', label: 'Relatórios', icon: BarChart2 },
    { href: '/settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden glass-panel border-b-0 border-b-[rgba(255,255,255,0.05)] p-4 flex justify-between items-center sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.5)]">
            <Rocket className="h-4 w-4 text-white" />
          </div>
          <h1 className="font-bold text-lg text-white tracking-wide">AutoService</h1>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-lg bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors border border-white/5"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar / Mobile Menu */}
      <AnimatePresence>
        {(isMobileMenuOpen || typeof window !== 'undefined' && window.innerWidth >= 768) && (
          <motion.aside
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={cn(
              "fixed inset-y-0 left-0 z-40 w-72 glass-panel border-l-0 border-y-0 border-r-[rgba(255,255,255,0.08)] transform md:translate-x-0 md:static md:h-screen shadow-[4px_0_24px_rgba(0,0,0,0.5)]",
              isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            )}
          >
            <div className="h-full flex flex-col bg-[rgba(11,15,25,0.4)]">
              <div className="p-8 border-b border-[rgba(255,255,255,0.05)] hidden md:block">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.4)]">
                    <Rocket className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h1 className="font-bold text-xl text-white tracking-wide">AutoService</h1>
                    <p className="text-[10px] text-blue-400 font-medium tracking-widest uppercase mt-0.5">Management Pro</p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 p-4 space-y-2 mt-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="relative block group"
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeNavIndicator"
                          className="absolute inset-0 bg-gradient-to-r from-[rgba(59,130,246,0.15)] to-transparent border-l-2 border-blue-500 rounded-r-lg"
                        />
                      )}
                      <div className={cn(
                        "relative flex items-center gap-3 px-4 py-3.5 rounded-lg text-sm font-medium transition-all duration-300",
                        isActive
                          ? "text-blue-400"
                          : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                      )}>
                        <Icon className={cn(
                          "h-5 w-5 transition-transform duration-300",
                          isActive ? "scale-110 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]" : "group-hover:scale-110"
                        )} />
                        {item.label}
                      </div>
                    </Link>
                  );
                })}
              </nav>

              <div className="p-4 m-4 rounded-xl border border-white/5 bg-gradient-to-b from-white/[0.03] to-transparent">
                <div className="flex items-center gap-3 px-2 py-2">
                  <div className="relative">
                    <div className="h-10 w-10 rounded-full bg-slate-800 border border-slate-700 p-0.5">
                      <img src="https://ui-avatars.com/api/?name=Admin+User&background=0D8ABC&color=fff&bold=true" alt="Admin" className="rounded-full w-full h-full" />
                    </div>
                    <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[#111827]"></div>
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-slate-200">Admin User</p>
                    <p className="text-slate-500 text-xs">admin@autoservice.com</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-[calc(100vh-64px)] md:h-screen relative z-0">
        <div className="max-w-6xl mx-auto h-full w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
