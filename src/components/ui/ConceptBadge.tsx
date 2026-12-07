import React, { useEffect, useState } from 'react';
import { BookOpen, Info, X } from 'lucide-react';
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!term) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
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
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={term.term}
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 shadow-2xl p-5 text-left text-xs sm:text-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Concepto financiero
                </span>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                  {term.term}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar explicación"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {term.explanation}
            </p>

            <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-200">
              <strong>Ejemplo práctico:</strong> {term.example}
            </div>

            {term.watchOut && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200">
                <strong>Ojo al comparar:</strong> {term.watchOut}
              </div>
            )}

            <div className="pt-1 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('glosario', term.id);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Ver en el Glosario completo →
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-bold"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
