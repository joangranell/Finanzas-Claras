import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { useApp } from '../../store/AppContext';
import {
  ConsentChoice,
  getSavedConsent,
  updateAnalyticsConsent,
} from '../../utils/analytics';
import { Navbar } from './Navbar';
import { CompareDock } from '../ui/CompareDock';
import { CookieBanner } from '../ui/CookieBanner';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toastMessage, route, scenarios, showToast } = useApp();
  const [cookieBannerVisible, setCookieBannerVisible] = useState<boolean>(
    () => getSavedConsent() === null
  );
  const hasCompareDock = scenarios.length > 0 && route !== 'comparar';

  const handleCookieChoice = (choice: ConsentChoice) => {
    updateAnalyticsConsent(choice, route);
    setCookieBannerVisible(false);
    showToast(
      choice === 'granted'
        ? 'Preferencia guardada: analítica anónima activada'
        : 'Preferencia guardada: solo almacenamiento esencial'
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-28">
        {children}
      </main>

      <CompareDock />

      <CookieBanner
        visible={cookieBannerVisible}
        lifted={hasCompareDock}
        onChoice={handleCookieChoice}
      />

      {toastMessage && (
        <div className="no-print fixed top-20 right-4 z-50 rounded-xl bg-slate-900 dark:bg-teal-600 text-white px-4 py-2.5 text-xs font-bold shadow-xl border border-slate-700 dark:border-teal-400">
          ✓ {toastMessage}
        </div>
      )}

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              <strong>{BRAND.name}</strong> · Tus cifras y cálculos son 100% locales en tu navegador. Orientación educativa (normativa {BRAND.country}).
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span>Estimaciones orientativas sin carácter vinculante.</span>
            <button
              type="button"
              onClick={() => setCookieBannerVisible(true)}
              className="underline hover:text-teal-700 dark:hover:text-teal-300 font-semibold"
            >
              Preferencias de cookies
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
