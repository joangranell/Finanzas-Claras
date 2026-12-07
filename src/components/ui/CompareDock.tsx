import React from 'react';
import { ArrowRight, Scale, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const CompareDock: React.FC = () => {
  const { scenarios, route, navigate, removeScenario } = useApp();

  if (scenarios.length === 0 || route === 'comparar') return null;

  return (
    <div className="no-print fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-3xl rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white border border-slate-700/80 shadow-2xl px-4 py-3 backdrop-blur-md flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 grid place-items-center shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-teal-300">
              Comparador ({scenarios.length} {scenarios.length === 1 ? 'escenario guardado' : 'escenarios guardados'})
            </p>
            <div className="flex items-center gap-1.5 mt-1 overflow-x-auto pb-0.5">
              {scenarios.slice(-3).map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 text-[11px] bg-white/10 rounded-md px-2 py-0.5 whitespace-nowrap"
                >
                  <span className="truncate max-w-[130px]">{s.name}</span>
                  <button
                    type="button"
                    onClick={() => removeScenario(s.id)}
                    aria-label={`Quitar ${s.name}`}
                    className="text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {scenarios.length > 3 && (
                <span className="text-[11px] text-slate-400">+{scenarios.length - 3} más</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('comparar')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-xs transition-colors shrink-0"
        >
          Comparar ahora
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
