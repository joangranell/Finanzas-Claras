import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { ConsentChoice } from '../../utils/analytics';

interface CookieBannerProps {
  visible: boolean;
  lifted?: boolean;
  onChoice: (choice: ConsentChoice) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  visible,
  lifted = false,
  onChoice,
}) => {
  if (!visible) return null;

  return (
    <div
      className={`no-print fixed ${
        lifted ? 'bottom-24' : 'bottom-4'
      } left-4 right-4 sm:right-auto sm:max-w-md z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 space-y-3 transition-all`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 grid place-items-center shrink-0">
          <Cookie className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            Privacidad y analítica anónima
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Usamos <strong>Google Analytics</strong> únicamente para saber qué simuladores resultan más útiles.{' '}
            <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
              <ShieldCheck className="w-3.5 h-3.5 inline" />
              Nunca enviamos tus importes, salarios ni simulaciones.
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => onChoice('denied')}
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Solo esenciales
        </button>
        <button
          type="button"
          onClick={() => onChoice('granted')}
          className="px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-teal-600 hover:bg-teal-700 transition-colors shadow-xs"
        >
          Aceptar analítica
        </button>
      </div>
    </div>
  );
};
