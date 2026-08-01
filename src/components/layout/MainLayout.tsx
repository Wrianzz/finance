import { Link, Outlet, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  Wallet, 
  Target, 
  BarChart3, 
  Tags, 
  Settings,
  Menu,
  X,
  Plus
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn, formatCurrency } from '@/lib/utils';
import { db } from '@/lib/db';
import { getAvailableSpendingBalance } from '@/lib/finance';
import { Button } from '@/components/ui';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Transactions', path: '/transactions', icon: ArrowRightLeft },
  { name: 'Budgets', path: '/budgets', icon: Wallet },
  { name: 'Savings Goals', path: '/savings', icon: Target },
  { name: 'Reports', path: '/reports', icon: BarChart3 },
  { name: 'Categories', path: '/categories', icon: Tags },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export default function MainLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    const updateBalance = async () => {
      try {
        // Gunakan 'await' karena ini memanggil API Appwrite
        const txs = await db.getTransactions();
        const goals = await db.getSavingsGoals();
        
        // Setelah datanya utuh menjadi array, baru kalkulasi balance
        setBalance(getAvailableSpendingBalance(txs, goals));
      } catch (error) {
        console.error("Gagal mengambil data saldo untuk Layout:", error);
      }
    };
    
    updateBalance();
    
    // db.subscribe dihapus karena sudah tidak relevan di ekosistem cloud
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-50">
      {/* Mobile sidebar backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-neutral-950/50 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 transition-transform lg:translate-x-0 lg:static lg:block",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-full flex-col">
          {/* Logo & Close */}
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2 font-bold text-lg">
              <div className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 p-1.5 rounded-lg">
                <Wallet className="h-5 w-5" />
              </div>
              Wrianzz Wallet
            </div>
            <button 
              className="lg:hidden p-2 text-neutral-500"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Balance Summary */}
          <div className="px-4 py-4 sm:px-6">
            <div className="rounded-xl bg-neutral-100 dark:bg-neutral-800 p-4">
              <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">Available Balance</p>
              <p className="mt-1 text-2xl font-bold tracking-tight">
                {formatCurrency(balance)}
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white" 
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 hover:text-neutral-900 dark:hover:text-white"
                  )}
                >
                  <item.icon className={cn("h-5 w-5", isActive ? "text-neutral-900 dark:text-white" : "text-neutral-400")} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="flex h-16 shrink-0 items-center gap-x-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 sm:gap-x-6 sm:px-6 lg:hidden">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-neutral-700 dark:text-neutral-200"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
          <div className="flex-1 font-semibold text-lg">
            {navItems.find(i => location.pathname.startsWith(i.path))?.name || 'Dashboard'}
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
