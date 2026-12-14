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
  const [consentChoice, setConsentChoice] = useState<ConsentChoice | null>(() => getSavedConsent());
  const [cookieBannerVisible, setCookieBannerVisible] = useState<boolean>(
    () => getSavedConsent() === null
  );
  const hasCompareDock = scenarios.length > 0 && route !== 'comparar';

  const handleCookieChoice = (choice: ConsentChoice) => {
    updateAnalyticsConsent(choice, route);
    setConsentChoice(choice);
    setCookieBannerVisible(false);
    showToast(
      choice === 'granted'
        ? 'Preferencia guardada: analítica anónima activada'
        : 'Preferencia guardada: solo almacenamiento esencial'
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-teal-700 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>

      <Navbar />

      <main
        id="main-content"
        className={`flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-7 ${
          hasCompareDock ? 'pb-40 sm:pb-28' : 'pb-16'
        } print:pb-0`}
      >
        {children}
      </main>

      <CompareDock />

      <CookieBanner
        visible={cookieBannerVisible}
        lifted={hasCompareDock}
        currentChoice={consentChoice}
        onChoice={handleCookieChoice}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed top-20 right-4 z-50 rounded-xl bg-slate-900 dark:bg-teal-700 text-white px-4 py-2.5 text-xs font-bold shadow-xl border border-slate-700 dark:border-teal-500"
        >
          ✓ {toastMessage}
        </div>
      )}

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
            <span>
              <strong>{BRAND.name}</strong> · Tus cifras y cálculos son 100% locales en tu navegador. Orientación educativa (normativa {BRAND.country}).
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span>Estimaciones orientativas sin carácter vinculante.</span>
            <button
              type="button"
              onClick={() => setCookieBannerVisible(true)}
              className="underline hover:text-teal-800 dark:hover:text-teal-300 font-semibold"
            >
              Preferencias de cookies
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
