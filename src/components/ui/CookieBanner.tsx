import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { ConsentChoice } from '../../utils/analytics';

interface CookieBannerProps {
  visible: boolean;
  lifted?: boolean;
  currentChoice?: ConsentChoice | null;
  onChoice: (choice: ConsentChoice) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  visible,
  lifted = false,
  currentChoice,
  onChoice,
}) => {
  if (!visible) return null;

  return (
    <section
      role="region"
      aria-label="Preferencias de cookies y analítica"
      className={`no-print fixed ${
        lifted ? 'bottom-40 sm:bottom-24' : 'bottom-4'
      } left-4 right-4 sm:right-auto sm:max-w-md z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 space-y-3 transition-all`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 grid place-items-center shrink-0">
          <Cookie className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            Privacidad y analítica anónima
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Solo si aceptas, cargamos <strong>Google Analytics</strong> para medir qué simuladores son más útiles.{' '}
            <span className="font-semibold text-teal-800 dark:text-teal-300">
              <ShieldCheck className="w-3.5 h-3.5 inline mr-0.5" aria-hidden="true" />
              Nunca enviamos tus importes, salarios ni enlaces con datos.
            </span>
          </p>
          {currentChoice && (
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Estado actual: {currentChoice === 'granted' ? 'Analítica activada' : 'Solo esenciales'}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => onChoice('denied')}
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Solo esenciales
        </button>
        <button
          type="button"
          onClick={() => onChoice('granted')}
          className="px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-teal-700 hover:bg-teal-800 transition-colors shadow-xs"
        >
          Aceptar analítica
        </button>
      </div>
    </section>
  );
};
