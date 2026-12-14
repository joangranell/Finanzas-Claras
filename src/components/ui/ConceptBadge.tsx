import React, { useState } from 'react';
import { BookOpen, Info, X } from 'lucide-react';
import { getGlossaryTerm } from '../../content/glossary';
import { useApp } from '../../store/AppContext';
import { Modal } from './Modal';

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
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label === '?' ? `Explicación de ${term.term}` : undefined}
        className={`no-print inline-flex items-center justify-center gap-1 rounded-full font-semibold transition-colors ${
          compact
            ? 'min-w-6 min-h-6 text-[11px] px-2 py-0.5 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300'
            : 'min-h-7 text-xs px-2.5 py-1 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
        }`}
      >
        <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{label ?? `¿Qué es ${term.shortTitle}?`}</span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} ariaLabel={term.term}>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 shadow-2xl p-5 text-left text-xs sm:text-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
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
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {term.explanation}
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-200">
            <strong>Ejemplo práctico:</strong> {term.example}
          </div>

          {term.watchOut && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 text-xs text-amber-950 dark:text-amber-200">
              <strong>Ojo al comparar:</strong> {term.watchOut}
            </div>
          )}

          <div className="pt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('glosario', term.id);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Ver en el Glosario completo →
            </button>
            <button
              type="button"
              data-autofocus="true"
              onClick={() => setOpen(false)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 text-white text-xs font-bold"
            >
              Entendido
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
