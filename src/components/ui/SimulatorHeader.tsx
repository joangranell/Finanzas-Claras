import React from 'react';
import { ArrowLeft, Printer, Scale, Share2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { trackEvent } from '../../utils/analytics';

interface SimulatorHeaderProps {
  badge: string;
  title: string;
  description: string;
  onShare?: () => void;
  onAddCompare?: () => void;
}

export const SimulatorHeader: React.FC<SimulatorHeaderProps> = ({
  badge,
  title,
  description,
  onShare,
  onAddCompare,
}) => {
  const { navigate, route } = useApp();

  const handlePrint = () => {
    trackEvent('export_pdf', { simulator: route });
    window.print();
  };

  return (
    <div className="mb-7 space-y-4">
      <div className="no-print flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Volver a todos los simuladores
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Compartir enlace
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar PDF
          </button>
          {onAddCompare && (
            <button
              type="button"
              onClick={onAddCompare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              + Añadir para comparar
            </button>
          )}
        </div>
      </div>

      <div>
        <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800 px-2.5 py-0.5 rounded-full mb-2">
          {badge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          {description}
        </p>
      </div>
    </div>
  );
};
