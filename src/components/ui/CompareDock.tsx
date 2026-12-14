import React from 'react';
import { ArrowRight, Scale, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const CompareDock: React.FC = () => {
  const { scenarios, route, navigate, removeScenario } = useApp();

  if (scenarios.length === 0 || route === 'comparar') return null;

  return (
    <div className="no-print fixed bottom-4 inset-x-3 sm:inset-x-4 z-40 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-3xl rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white border border-slate-700/80 shadow-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 grid place-items-center shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-teal-300 truncate">
              Comparador ({scenarios.length} {scenarios.length === 1 ? 'escenario' : 'escenarios'})
            </p>
            <div className="hidden sm:flex items-center gap-1.5 mt-1 overflow-x-auto pb-0.5">
              {scenarios.slice(-3).map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 text-[11px] bg-white/10 rounded-md pl-2 pr-1 py-0.5 whitespace-nowrap"
                >
                  <span className="truncate max-w-[130px]">{s.name}</span>
                  <button
                    type="button"
                    onClick={() => removeScenario(s.id)}
                    aria-label={`Quitar ${s.name}`}
                    className="p-1 text-slate-300 hover:text-rose-300 rounded"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {scenarios.length > 3 && (
                <span className="text-[11px] text-slate-300">+{scenarios.length - 3} más</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('comparar')}
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs transition-colors shrink-0 whitespace-nowrap"
        >
          Comparar
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
