import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, CheckCircle2, Lightbulb, XCircle } from 'lucide-react';
import { calculateSubrogation, SubrogationInput } from '../engines/subrogation';
import { useApp } from '../store/AppContext';
import { formatEur, getParamNumber, readShareParams, shareSimulation } from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';

const DEFAULTS: SubrogationInput = {
  remainingPrincipal: 165000,
  remainingYears: 20,
  currentTinPct: 3.9,
  newTinPct: 2.75,
  earlyCancellationFeePct: 0.25,
  appraisalAndAdminCostsEur: 450,
  currentAnnualLinkedEur: 550,
  newAnnualLinkedEur: 450,
};

export const SubrogationPage: React.FC = () => {
  const { showToast } = useApp();

  const [input, setInput] = useState<SubrogationInput>(() => {
    const sp = readShareParams('subrogacion');
    if (!sp) return DEFAULTS;
    return {
      remainingPrincipal: getParamNumber(sp, 'p', DEFAULTS.remainingPrincipal, 0, 5000000),
      remainingYears: getParamNumber(sp, 'y', DEFAULTS.remainingYears, 1, 40),
      currentTinPct: getParamNumber(sp, 'ct', DEFAULTS.currentTinPct, 0, 20),
      newTinPct: getParamNumber(sp, 'nt', DEFAULTS.newTinPct, 0, 20),
      earlyCancellationFeePct: getParamNumber(sp, 'fee', DEFAULTS.earlyCancellationFeePct, 0, 10),
      appraisalAndAdminCostsEur: getParamNumber(sp, 'adm', DEFAULTS.appraisalAndAdminCostsEur, 0, 20000),
      currentAnnualLinkedEur: getParamNumber(sp, 'cl', DEFAULTS.currentAnnualLinkedEur, 0, 10000),
      newAnnualLinkedEur: getParamNumber(sp, 'nl', DEFAULTS.newAnnualLinkedEur, 0, 10000),
    };
  });
  const [snapshot, setSnapshot] = useState<SubrogationInput | null>(null);

  const update = <K extends keyof SubrogationInput>(key: K, val: SubrogationInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: SubrogationInput) => SubrogationInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculateSubrogation(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'subrogacion',
      {
        p: input.remainingPrincipal,
        y: input.remainingYears,
        ct: input.currentTinPct,
        nt: input.newTinPct,
        fee: input.earlyCancellationFeePct,
        adm: input.appraisalAndAdminCostsEur,
        cl: input.currentAnnualLinkedEur,
        nl: input.newAnnualLinkedEur,
      },
      showToast
    );

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Vivienda · Subrogación"
        title="¿Me compensa cambiar mi hipoteca de banco?"
        description="Calcula el ahorro real en intereses y seguros frente a los costes de subrogación (comisión + tasación) para saber en cuántos meses amortizas el cambio."
        onShare={handleShare}
      />

      <WhatIfBar
        hasModified={Boolean(snapshot)}
        onReset={() => {
          if (snapshot) {
            setInput(snapshot);
            setSnapshot(null);
          }
        }}
        actions={[
          {
            id: 'expensiveInsurance',
            label: '¿Y si el nuevo banco exige 1.100 €/año en seguros?',
            apply: () => applyWhatIf((p) => ({ ...p, newAnnualLinkedEur: 1100 })),
          },
          {
            id: 'noFee',
            label: '¿Y si mi hipoteca no tiene comisión (0%)?',
            apply: () => applyWhatIf((p) => ({ ...p, earlyCancellationFeePct: 0 })),
          },
          {
            id: 'smallDrop',
            label: '¿Y si solo baja 0,30% el TIN?',
            apply: () => applyWhatIf((p) => ({ ...p, newTinPct: Number(Math.max(0.5, p.currentTinPct - 0.3).toFixed(2)) })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
          <SmartSlider label="Capital pendiente actual" value={input.remainingPrincipal} onChange={(v) => update('remainingPrincipal', v)} min={20000} max={500000} step={5000} unit="€" />
          <SmartSlider label="Años que te quedan" value={input.remainingYears} onChange={(v) => update('remainingYears', v)} min={2} max={35} step={1} unit="años" />
          <SmartSlider label="Tu TIN actual" value={input.currentTinPct} onChange={(v) => update('currentTinPct', v)} min={1.0} max={7.5} step={0.05} unit="%" glossaryId="tin" />
          <SmartSlider label="Nuevo TIN ofrecido por otro banco" value={input.newTinPct} onChange={(v) => update('newTinPct', v)} min={1.0} max={7.0} step={0.05} unit="%" glossaryId="subrogacion" />
          <SmartSlider label="Comisión por subrogación / cancelación" value={input.earlyCancellationFeePct} onChange={(v) => update('earlyCancellationFeePct', v)} min={0} max={2.0} step={0.05} unit="%" />
          <SmartSlider label="Coste tasación y gastos de cambio" value={input.appraisalAndAdminCostsEur} onChange={(v) => update('appraisalAndAdminCostsEur', v)} min={0} max={2500} step={50} unit="€" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <SmartSlider label="Seguros anuales actuales" value={input.currentAnnualLinkedEur} onChange={(v) => update('currentAnnualLinkedEur', v)} min={0} max={2000} step={50} unit="€/a" />
            <SmartSlider label="Seguros anuales banco nuevo" value={input.newAnnualLinkedEur} onChange={(v) => update('newAnnualLinkedEur', v)} min={0} max={2000} step={50} unit="€/a" />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className={`rounded-3xl p-6 shadow-md border space-y-5 ${
            result.worthSwitching
              ? 'bg-gradient-to-br from-emerald-50 via-white to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 border-emerald-200 dark:border-emerald-800'
              : 'bg-gradient-to-br from-rose-50 via-white to-white dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900 border-rose-200 dark:border-rose-800'
          }`}>
            <div className="flex items-start gap-3">
              {result.worthSwitching ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-8 h-8 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Análisis de subrogación
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {result.worthSwitching
                    ? `Sí compensa: ahorras ${formatEur(result.netTotalSavings)} netos`
                    : 'No compensa cambiar con estas condiciones'}
                </h2>
                {result.breakEvenMonths !== null && result.worthSwitching && (
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                    Recuperas los gastos del cambio ({formatEur(result.switchingCostsTotal)}) en solo{' '}
                    <span className="font-mono underline">{result.breakEvenMonths} meses</span>.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Tu cuota actual</p>
                <p className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                  {formatEur(result.currentMonthlyPayment)}/mes
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Nueva cuota estimada</p>
                <p className="text-lg font-extrabold font-mono text-teal-800 dark:text-teal-300">
                  {formatEur(result.newMonthlyPayment)}/mes
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {result.monthlyQuotaDiff >= 0 ? 'Baja' : 'Sube'} {formatEur(Math.abs(result.monthlyQuotaDiff))}/mes
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Coste inicial del cambio</p>
                <p className="text-lg font-extrabold font-mono text-amber-700 dark:text-amber-400">
                  {formatEur(result.switchingCostsTotal)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>Ahorro real mensual (incluyendo diferencia de seguros):</strong>{' '}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {result.effectiveMonthlySavings >= 0 ? '+' : ''}
                  {formatEur(result.effectiveMonthlySavings)}/mes
                </strong>
                . Fíjate siempre en el coste anual de los seguros exigidos por el nuevo banco: unos seguros demasiado caros pueden comerse toda la rebaja del TIN.
              </p>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <ArrowRightLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                Recuerda pedir siempre una contraoferta (novación) a tu banco actual antes de irte.
              </span>
              <ConceptBadge glossaryId="subrogacion" compact />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
