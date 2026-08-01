import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import DashboardPage from '@/pages/Dashboard';
import TransactionsPage from '@/pages/Transactions';
import CategoriesPage from '@/pages/Categories';
import BudgetsPage from '@/pages/Budgets';
import SavingsPage from '@/pages/Savings';
import ReportsPage from '@/pages/Reports';
import SettingsPage from '@/pages/Settings';
import AuthPage from '@/pages/Auth';
import { account } from '@/lib/appwrite';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  // Fungsi pengecekan status login ke Appwrite server
  const checkAuth = async () => {
    try {
      await account.get();
      setIsAuthenticated(true);
    } catch (error) {
      setIsAuthenticated(false);
    }
  };

  // 1. Effect untuk cek autentikasi
  useEffect(() => {
    checkAuth();
  }, []);

  // 2. Effect BARU untuk setup Theme (Light Mode Default)
  useEffect(() => {
    // Gunakan 'light' sebagai default jika belum pernah disetting
    const savedTheme = localStorage.getItem('theme') || 'light';
    const root = window.document.documentElement;

    root.classList.remove('light', 'dark');

    if (savedTheme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(savedTheme);
    }
  }, []);

  // Menampilkan state loading sejenak saat mencek session internet
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 text-neutral-500">
        Loading Session...
      </div>
    );
  }

  // Jika tidak terautentikasi, paksa render halaman login
  if (!isAuthenticated) {
    return <AuthPage onAuthSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/savings" element={<SavingsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}