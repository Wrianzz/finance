import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Select,
  Label,
} from '@/components/ui';
import { account } from '@/lib/appwrite';

type Theme = 'light' | 'dark' | 'system';

export default function Settings() {
  // Ambil theme terakhir dari localStorage.
  // Fallback ke "system" jika belum pernah diset.
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('theme');

    if (
      savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'system'
    ) {
      return savedTheme;
    }

    return 'system';
  });

  /**
   * Terapkan theme ke <html>
   * sekaligus simpan preference ke localStorage.
   */
  useEffect(() => {
    const root = window.document.documentElement;

    const applyTheme = (currentTheme: Theme) => {
      root.classList.remove('light', 'dark');

      if (currentTheme === 'system') {
        const systemTheme = window.matchMedia(
          '(prefers-color-scheme: dark)'
        ).matches
          ? 'dark'
          : 'light';

        root.classList.add(systemTheme);
      } else {
        root.classList.add(currentTheme);
      }
    };

    applyTheme(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  /**
   * Jika theme = system, dengarkan perubahan theme OS
   * secara real-time.
   */
  useEffect(() => {
    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = () => {
      const root = window.document.documentElement;

      root.classList.remove('light', 'dark');
      root.classList.add(mediaQuery.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [theme]);

  /**
   * Logout session Appwrite saat ini.
   */
  const handleLogout = async () => {
    const confirmed = confirm(
      'Apakah kamu yakin ingin keluar dari akun?'
    );

    if (!confirmed) return;

    try {
      await account.deleteSession('current');

      // Reload agar App.tsx mendeteksi bahwa session
      // sudah tidak tersedia.
      window.location.reload();
    } catch (error) {
      console.error('Failed to logout:', error);
      alert('Gagal keluar dari akun. Silakan coba lagi.');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Settings
        </h1>
      </div>

      <div className="grid gap-6">
        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>

            <CardDescription>
              Manage your app preferences and settings.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Currency */}
            <div className="space-y-2 max-w-md">
              <Label htmlFor="currency">
                Currency
              </Label>

              <Select
                id="currency"
                value="IDR"
                disabled
              >
                <option value="IDR">
                  Indonesian Rupiah (IDR)
                </option>
              </Select>

              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Currently locked to IDR as per initial setup.
              </p>
            </div>

            {/* Theme */}
            <div className="space-y-2 max-w-md">
              <Label htmlFor="theme">
                Theme
              </Label>

              <Select
                id="theme"
                value={theme}
                onChange={(e) =>
                  setTheme(e.target.value as Theme)
                }
              >
                <option value="light">
                  Light
                </option>

                <option value="dark">
                  Dark
                </option>

                <option value="system">
                  System Preference
                </option>
              </Select>

              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Choose how FinanceManager appears on your device.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Account Session */}
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600 dark:text-red-500">
              Account Session
            </CardTitle>

            <CardDescription>
              Manage your current account session.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div>
              <p className="text-sm font-medium mb-2 text-gray-900 dark:text-white">
                Log Out Account
              </p>

              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
                Keluar dari sesi akun saat ini di perangkat ini.
              </p>

              <Button
                variant="destructive"
                onClick={handleLogout}
              >
                Log Out Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}