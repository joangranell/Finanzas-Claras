import React, { useState } from 'react';
import { BookOpen, Info } from 'lucide-react';
import { getGlossaryTerm } from '../../content/glossary';
import { useApp } from '../../store/AppContext';

interface ConceptBadgeProps {
  glossaryId: string;
  label?: string;
  compact?: boolean;
}

export const ConceptBadge: React.FC<ConceptBadgeProps> = ({
  glossaryId,
  label,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const { navigate } = useApp();
  const term = getGlossaryTerm(glossaryId);

  if (!term) return null;

  return (
    <div className="inline-block relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`no-print inline-flex items-center gap-1 rounded-full font-semibold transition-colors ${
          compact
            ? 'text-[11px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300'
            : 'text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
        }`}
      >
        <Info className="w-3 h-3 shrink-0" />
        <span>{label ?? `¿Qué es ${term.shortTitle}?`}</span>
      </button>

      {open && (
        <div className="mt-2 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 shadow-lg text-left text-xs space-y-2 max-w-md z-30">
          <div className="flex items-start justify-between gap-2">
            <p className="font-bold text-slate-900 dark:text-white text-sm">{term.term}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold"
            >
              ✕
            </button>
          </div>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{term.explanation}</p>
          <div className="bg-slate-50 dark:bg-slate-800/80 rounded-lg p-2.5 text-slate-700 dark:text-slate-200">
            <strong>Ejemplo práctico:</strong> {term.example}
          </div>
          {term.watchOut && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg p-2.5 text-amber-900 dark:text-amber-200">
              <strong>Ojo al comparar:</strong> {term.watchOut}
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('glosario', term.id)}
            className="inline-flex items-center gap-1.5 font-bold text-teal-700 dark:text-teal-400 hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Abrir en el Glosario completo →
          </button>
        </div>
      )}
    </div>
  );
};
