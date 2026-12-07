import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

export interface WhatIfAction {
  id: string;
  label: string;
  description?: string;
  apply: () => void;
}

interface WhatIfBarProps {
  actions: WhatIfAction[];
  onReset?: () => void;
  hasModified?: boolean;
}

export const WhatIfBar: React.FC<WhatIfBarProps> = ({ actions, onReset, hasModified }) => {
  return (
    <div className="no-print rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/70 p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-600 text-white">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
            Prueba escenarios "¿Y si...?" en 1 clic
          </span>
        </div>
        {onReset && hasModified && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar valores iniciales
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {actions.map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={act.apply}
            title={act.description}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-900 dark:text-indigo-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 dark:hover:bg-indigo-600 transition-all shadow-2xs"
          >
            {act.label}
          </button>
        ))}
      </div>
    </div>
  );
};
