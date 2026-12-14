import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { FINANCIAL_MYTHS, GLOSSARY_TERMS, GlossaryTerm } from '../content/glossary';
import { useApp } from '../store/AppContext';

const CATEGORIES: { id: 'all' | GlossaryTerm['category']; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'general', label: 'Esenciales (TIN/TAE)' },
  { id: 'hipotecas', label: 'Hipotecas' },
  { id: 'prestamos', label: 'Préstamos' },
  { id: 'laboral', label: 'Laboral / IRPF' },
  { id: 'ahorro', label: 'Ahorro e Inversión' },
];

export const GlossaryPage: React.FC = () => {
  const { glossaryFocusId, clearGlossaryFocus } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | GlossaryTerm['category']>('all');
  const [revealedMyths, setRevealedMyths] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!glossaryFocusId) return;
    setCategory('all');
    setQuery('');
    let timerId: number | undefined;
    const rafId = requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        const el = document.getElementById(`term-${glossaryFocusId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    });
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [glossaryFocusId]);

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.explanation.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const toggleMyth = (id: string) => {
    setRevealedMyths((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 rounded-full">
          <BookOpen className="w-3.5 h-3.5" />
          Academia Financiera
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Glosario Interactivo y Mitos Financieros
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Todos los conceptos clave explicados sin tecnicismos innecesarios, con ejemplos numéricos reales y alertas prácticas.
        </p>
      </div>

      {/* MITOS FINANCIEROS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            ¿Verdadero o Falso? Mitos financieros muy extendidos
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Haz clic en cada afirmación para comprobar la respuesta y su explicación matemática.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FINANCIAL_MYTHS.map((myth) => {
            const open = Boolean(revealedMyths[myth.id]);
            return (
              <button
                key={myth.id}
                type="button"
                aria-expanded={open}
                onClick={() => toggleMyth(myth.id)}
                className={`text-left cursor-pointer rounded-2xl border p-5 transition-all flex flex-col justify-between gap-3 ${
                  open
                    ? myth.isTrue
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                      : 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {myth.statement}
                </p>

                {!open ? (
                  <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                    Pulsa para descubrir la respuesta →
                  </span>
                ) : (
                  <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                        myth.isTrue
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {myth.isTrue ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                      )}
                      {myth.verdictTitle}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {myth.explanation}
                    </p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* DICCIONARIO */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar concepto financiero en el glosario"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (glossaryFocusId) clearGlossaryFocus();
              }}
              placeholder="Buscar concepto (ej. TAE, TIN, Euríbor, IRPF...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar términos por categoría">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border ${
                  category === c.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTerms.map((term) => {
            const isFocused = glossaryFocusId === term.id;
            return (
              <article
                key={term.id}
                id={`term-${term.id}`}
                className={`rounded-2xl bg-white dark:bg-slate-900 border p-5 space-y-3 transition-all ${
                  isFocused
                    ? 'border-teal-500 ring-2 ring-teal-500/30 shadow-md'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {term.term}
                    </h3>
                    <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 mt-0.5">
                      {term.summary}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                    {term.category}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {term.explanation}
                </p>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs text-slate-700 dark:text-slate-200">
                  <strong className="text-slate-900 dark:text-white">Ejemplo práctico: </strong>
                  {term.example}
                </div>

                {term.watchOut && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>{term.watchOut}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {filteredTerms.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
            No hemos encontrado términos que coincidan con "{query}". Prueba con "TAE", "Euríbor" o "IRPF".
          </div>
        )}
      </section>
    </div>
  );
};
