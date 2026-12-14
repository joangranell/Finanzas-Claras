import React, { useEffect, useId, useState } from 'react';
import { BookOpen, HelpCircle } from 'lucide-react';
import { getGlossaryTerm } from '../../content/glossary';
import { useApp } from '../../store/AppContext';

export interface SliderPreset {
  label: string;
  value: number;
}

interface SmartSliderProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  glossaryId?: string;
  helpTitle?: string;
  helpText?: string;
  presets?: SliderPreset[];
  hint?: string;
}

/**
 * Parsea números en formato español:
 * - Si step >= 1 (enteros / euros), elimina separadores de miles con punto ("240.000" -> 240000).
 * - Si hay coma decimal ("2,75" o "1.500,50"), la convierte en punto decimal.
 */
function parseSpanishNumber(raw: string, isIntegerField: boolean): number {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (cleaned === '') return Number.NaN;

  if (cleaned.includes(',')) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }

  // Si tiene varios puntos ("1.200.000") o es campo entero con punto de miles ("240.000")
  if (
    (cleaned.match(/\./g)?.length ?? 0) > 1 ||
    (isIntegerField && /^\d{1,3}\.\d{3}$/.test(cleaned))
  ) {
    return Number(cleaned.replace(/\./g, ''));
  }

  return Number(cleaned);
}

export const SmartSlider: React.FC<SmartSliderProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  glossaryId,
  helpTitle,
  helpText,
  presets,
  hint,
}) => {
  const inputId = useId();
  const [openHelp, setOpenHelp] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const { navigate } = useApp();

  useEffect(() => {
    if (!isEditing) {
      setDraft(Number.isFinite(value) ? String(value) : '0');
    }
  }, [value, isEditing]);

  const glossaryTerm = glossaryId ? getGlossaryTerm(glossaryId) : undefined;
  const hasHelp = Boolean(glossaryTerm || helpText);

  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  const isIntegerField = step >= 1;
  const hardMax = unit === '%' ? Math.max(max, 100) : max * 4;

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    if (raw.trim() === '') return;
    const parsed = parseSpanishNumber(raw, isIntegerField);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(hardMax, Math.max(0, parsed)));
    }
  };

  const commitDraft = () => {
    setIsEditing(false);
    const parsed = parseSpanishNumber(draft, isIntegerField);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const finalVal = Math.min(hardMax, Math.max(min, parsed));
    onChange(finalVal);
    setDraft(String(finalVal));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2 flex-wrap sm:flex-nowrap">
        <div className="flex items-start gap-1.5 min-w-0 flex-1 pt-0.5">
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug"
          >
            {label}
          </label>
          {hasHelp && (
            <button
              type="button"
              onClick={() => setOpenHelp((o) => !o)}
              aria-label={`Explicación sobre ${label}`}
              aria-expanded={openHelp}
              title="¿Qué es este concepto?"
              className={`no-print inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors shrink-0 -mt-0.5 ${
                openHelp
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-teal-800 hover:bg-teal-100 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-slate-700'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 bg-teal-50/80 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800 rounded-lg px-2.5 py-1 focus-within:ring-2 focus-within:ring-teal-500 shrink-0">
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            value={isEditing ? draft : Number.isFinite(value) ? String(value) : '0'}
            onFocus={(e) => {
              setIsEditing(true);
              setDraft(Number.isFinite(value) ? String(value) : '0');
              e.target.select();
            }}
            onChange={handleNumberChange}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                (e.target as HTMLInputElement).blur();
              }
            }}
            className="w-24 text-right font-mono font-bold text-sm text-teal-900 dark:text-teal-300 bg-transparent outline-none tabular-nums"
          />
          {unit && (
            <span className="text-xs font-bold text-teal-800 dark:text-teal-400 select-none">
              {unit}
            </span>
          )}
        </div>
      </div>

      {openHelp && hasHelp && (
        <div className="no-print rounded-xl bg-teal-50/90 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 p-3 text-xs text-teal-950 dark:text-teal-100 space-y-1.5">
          <p className="font-bold text-teal-900 dark:text-teal-200">
            {helpTitle ?? glossaryTerm?.term}
          </p>
          <p className="leading-relaxed text-teal-900/90 dark:text-teal-100/90">
            {helpText ?? glossaryTerm?.explanation}
          </p>
          {glossaryTerm?.example && (
            <p className="text-teal-900 dark:text-teal-200 bg-white/75 dark:bg-slate-900/60 rounded-lg px-2.5 py-1.5">
              <strong>Ejemplo:</strong> {glossaryTerm.example}
            </p>
          )}
          {glossaryTerm && (
            <button
              type="button"
              onClick={() => navigate('glosario', glossaryTerm.id)}
              className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-300 hover:underline pt-0.5"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Ver ficha completa en el Glosario →
            </button>
          )}
        </div>
      )}

      <div className="relative flex items-center py-1">
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden pointer-events-none absolute">
          <div
            className="h-full bg-gradient-to-r from-teal-700 to-teal-500 rounded-full transition-all duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={clamped}
          onChange={(e) => onChange(Number(e.target.value))}
          className="fin-slider relative z-10"
        />
      </div>

      {(presets?.length || hint) && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {presets && presets.length > 0 ? (
            <div className="no-print flex flex-wrap gap-1.5">
              {presets.map((p) => {
                const isActive = Math.abs(value - p.value) < 0.0001;
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onChange(p.value)}
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold transition-all border ${
                      isActive
                        ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600 hover:text-teal-800 dark:hover:text-teal-300'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span />
          )}
          {hint && <span className="text-xs text-slate-600 dark:text-slate-400">{hint}</span>}
        </div>
      )}
    </div>
  );
};
