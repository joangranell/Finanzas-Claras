import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  calculateMortgage,
  MortgageInput,
  MortgageType,
  PropertyType,
  simulateEarlyRepaymentAtYear,
  SPAIN_REGIONS,
} from '../engines/mortgage';
import { useApp } from '../store/AppContext';
import {
  formatEur,
  formatPct,
  getParamNumber,
  getParamString,
  readShareParams,
  shareSimulation,
} from '../utils/format';
import { useChartTheme } from '../hooks/useChartTheme';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';
import { AddToCompareModal } from '../components/ui/AddToCompareModal';

const DEFAULTS: MortgageInput = {
  propertyPrice: 240000,
  savings: 75000,
  years: 25,
  type: 'fixed',
  fixedTinPct: 2.9,
  euriborPct: 2.5,
  spreadPct: 0.65,
  mixedFixedYears: 5,
  propertyType: 'second_hand',
  regionId: 'madrid',
  openingFeePct: 0,
  annualLinkedCosts: 450,
  monthlyNetIncome: 3200,
};

export const MortgagePage: React.FC = () => {
  const { addScenario, showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<MortgageInput>(() => {
    const sp = readShareParams('hipoteca');
    if (!sp) return DEFAULTS;
    const t = getParamString(sp, 'type', DEFAULTS.type) as MortgageType;
    const pt = getParamString(sp, 'pt', DEFAULTS.propertyType) as PropertyType;
    const reg = getParamString(sp, 'reg', DEFAULTS.regionId);
    const validReg = SPAIN_REGIONS.some((r) => r.id === reg) ? reg : DEFAULTS.regionId;
    return {
      propertyPrice: getParamNumber(sp, 'price', DEFAULTS.propertyPrice, 0, 5000000),
      savings: getParamNumber(sp, 'sav', DEFAULTS.savings, 0, 5000000),
      years: getParamNumber(sp, 'yrs', DEFAULTS.years, 1, 40),
      type: ['fixed', 'variable', 'mixed'].includes(t) ? t : 'fixed',
      fixedTinPct: getParamNumber(sp, 'tin', DEFAULTS.fixedTinPct, 0, 25),
      euriborPct: getParamNumber(sp, 'eur', DEFAULTS.euriborPct, -2, 15),
      spreadPct: getParamNumber(sp, 'spr', DEFAULTS.spreadPct, 0, 10),
      mixedFixedYears: getParamNumber(sp, 'mfy', DEFAULTS.mixedFixedYears, 1, 35),
      propertyType: ['second_hand', 'new_build'].includes(pt) ? pt : 'second_hand',
      regionId: validReg,
      openingFeePct: getParamNumber(sp, 'open', DEFAULTS.openingFeePct, 0, 10),
      annualLinkedCosts: getParamNumber(sp, 'link', DEFAULTS.annualLinkedCosts, 0, 10000),
      monthlyNetIncome: getParamNumber(sp, 'inc', DEFAULTS.monthlyNetIncome, 0, 100000),
    };
  });
  const [showTable, setShowTable] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [snapshotBeforeWhatIf, setSnapshotBeforeWhatIf] = useState<MortgageInput | null>(null);
  const [earlyExtraAmount, setEarlyExtraAmount] = useState<number>(10000);
  const [earlyAtYear, setEarlyAtYear] = useState<number>(2);

  const update = <K extends keyof MortgageInput>(key: K, val: MortgageInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const result = useMemo(() => calculateMortgage(input), [input]);
  const earlyRepayment = useMemo(
    () => simulateEarlyRepaymentAtYear(result, earlyExtraAmount, earlyAtYear),
    [result, earlyExtraAmount, earlyAtYear]
  );

  const applyWhatIf = (fn: (prev: MortgageInput) => MortgageInput) => {
    if (!snapshotBeforeWhatIf) setSnapshotBeforeWhatIf(input);
    setInput((prev) => fn(prev));
  };

  const handleShare = () =>
    shareSimulation(
      'hipoteca',
      {
        price: input.propertyPrice,
        sav: input.savings,
        yrs: input.years,
        type: input.type,
        tin: input.fixedTinPct,
        eur: input.euriborPct,
        spr: input.spreadPct,
        mfy: input.mixedFixedYears,
        pt: input.propertyType,
        reg: input.regionId,
        open: input.openingFeePct,
        link: input.annualLinkedCosts,
        inc: input.monthlyNetIncome,
      },
      showToast
    );

  const typeLabel =
    input.type === 'fixed'
      ? 'Fija'
      : input.type === 'variable'
        ? 'Variable'
        : `Mixta (${result.effectiveMixedFixedYears}a fija)`;

  const defaultCompareName = `Hipoteca ${typeLabel} · ${formatPct(result.initialTinPct)} (${input.years}a)`;

  const handleConfirmCompare = (customName: string) => {
    const stress2 = result.stressScenarios.find((s) => s.euriborDelta === 2);
    addScenario({
      category: 'hipoteca',
      name: customName,
      subtitle: `${formatEur(result.loanAmount)} a ${input.years} años · ${typeLabel}`,
      metrics: [
        {
          key: 'monthly',
          label: 'Cuota mensual inicial',
          value: result.initialMonthlyPayment,
          formatted: `${formatEur(result.initialMonthlyPayment)}/mes`,
          better: 'lower',
        },
        {
          key: 'tin',
          label: 'TIN inicial',
          value: result.initialTinPct,
          formatted: formatPct(result.initialTinPct),
          better: 'lower',
          glossaryId: 'tin',
        },
        {
          key: 'tae',
          label: 'TAE estimada (para comparar)',
          value: result.estimatedTaePct,
          formatted: formatPct(result.estimatedTaePct),
          better: 'lower',
          glossaryId: 'tae',
        },
        {
          key: 'stress',
          label: 'Cuota si Euríbor +2%',
          value:
            input.type === 'fixed'
              ? result.initialMonthlyPayment
              : (stress2?.newMonthlyPayment ?? result.initialMonthlyPayment),
          formatted:
            input.type === 'fixed'
              ? `${formatEur(result.initialMonthlyPayment)} (sin cambio)`
              : `${formatEur(stress2?.newMonthlyPayment ?? result.initialMonthlyPayment)}/mes`,
          better: 'lower',
          glossaryId: 'euribor',
        },
        {
          key: 'interest',
          label: 'Intereses totales',
          value: result.totalInterest,
          formatted: formatEur(result.totalInterest),
          better: 'lower',
        },
        {
          key: 'totalCost',
          label: 'Total pagado al banco (incl. gastos/seguros)',
          value: result.totalPaidToBank,
          formatted: formatEur(result.totalPaidToBank),
          better: 'lower',
        },
      ],
      chartValues: {
        primaryLabel: 'Capital prestado',
        primaryValue: result.loanAmount,
        secondaryLabel: 'Intereses + comisiones + seguros',
        secondaryValue: result.totalInterest + result.openingFeeAmount + result.totalLinkedCosts,
      },
      highlightNote:
        input.type === 'fixed'
          ? `Cuota estable de ${formatEur(result.initialMonthlyPayment)}/mes durante ${input.years} años. Esfuerzo del ${result.effortRatioPct.toFixed(1)}% de tus ingresos.`
          : `Expuesta a cambios del Euríbor. Tasa de esfuerzo inicial del ${result.effortRatioPct.toFixed(1)}%.`,
    });
  };

  const chartData = result.yearlySchedule.map((r) => ({
    year: `Año ${r.year}`,
    Capital: Math.round(r.annualPrincipal),
    Intereses: Math.round(r.annualInterest),
  }));

  const effortTone =
    result.effortRatioPct <= 30
      ? { label: 'Zona saludable (≤ 30%)', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' }
      : result.effortRatioPct <= 35
        ? { label: 'Zona límite (30–35%)', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' }
        : { label: 'Esfuerzo elevado (> 35%)', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' };

  const per100Bank = result.loanAmount > 0 ? Math.round((result.totalPaidToBank / result.loanAmount) * 100) : 100;

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Simulador Core · Vivienda España"
        title="Simulador de Hipotecas (Fija, Variable y Mixta)"
        description="Calcula tu cuota, los impuestos reales según Comunidad Autónoma, tu TAE verdadera con seguros y qué ocurriría si sube el Euríbor."
        onShare={handleShare}
        onAddCompare={() => setCompareModalOpen(true)}
      />

      <WhatIfBar
        hasModified={Boolean(snapshotBeforeWhatIf)}
        onReset={() => {
          if (snapshotBeforeWhatIf) {
            setInput(snapshotBeforeWhatIf);
            setSnapshotBeforeWhatIf(null);
          }
        }}
        actions={[
          {
            id: 'shorter5',
            label: '¿Y si acorto 5 años?',
            apply: () => applyWhatIf((p) => ({ ...p, years: Math.max(5, p.years - 5) })),
          },
          {
            id: 'moreSavings',
            label: '¿Y si aporto +15.000 € de ahorro?',
            apply: () => applyWhatIf((p) => ({ ...p, savings: p.savings + 15000 })),
          },
          {
            id: 'euriborUp',
            label: '¿Y si el Euríbor sube +1,5%?',
            apply: () =>
              applyWhatIf((p) => ({
                ...p,
                type: p.type === 'fixed' ? 'variable' : p.type,
                euriborPct: Number((p.euriborPct + 1.5).toFixed(2)),
              })),
          },
          {
            id: 'noLinked',
            label: '¿Y si quito seguros del banco (+0,3% TIN)?',
            apply: () =>
              applyWhatIf((p) => ({
                ...p,
                annualLinkedCosts: 0,
                fixedTinPct: Number((p.fixedTinPct + 0.3).toFixed(2)),
                spreadPct: Number((p.spreadPct + 0.3).toFixed(2)),
              })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Tipo de hipoteca
                </span>
                <ConceptBadge glossaryId="euribor" label="¿Cómo funciona el Euríbor?" compact />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'fixed', title: 'Fija', desc: 'Misma cuota siempre' },
                    { id: 'variable', title: 'Variable', desc: 'Euríbor + diferencial' },
                    { id: 'mixed', title: 'Mixta', desc: 'Tramo fijo + variable' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={input.type === m.id}
                    onClick={() => update('type', m.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      input.type === m.id
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{m.title}</span>
                    <span
                      className={`block text-[11px] ${
                        input.type === m.id ? 'text-teal-50' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {m.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <SmartSlider
              label="Precio de la vivienda"
              value={input.propertyPrice}
              onChange={(v) => update('propertyPrice', v)}
              min={60000}
              max={800000}
              step={5000}
              unit="€"
              presets={[
                { label: '150k €', value: 150000 },
                { label: '240k €', value: 240000 },
                { label: '350k €', value: 350000 },
                { label: '500k €', value: 500000 },
              ]}
            />

            <SmartSlider
              label="Ahorros que aportas (entrada + gastos)"
              value={input.savings}
              onChange={(v) => update('savings', v)}
              min={10000}
              max={Math.max(300000, Math.round(input.propertyPrice * 0.8))}
              step={2500}
              unit="€"
              glossaryId="ltv"
              hint={`Financiación (LTV): ${result.ltvPct.toFixed(1)}%`}
              presets={[
                { label: '20% precio', value: Math.round(input.propertyPrice * 0.2) },
                { label: '30% (recomendado)', value: Math.round(input.propertyPrice * 0.3) },
                { label: '40% precio', value: Math.round(input.propertyPrice * 0.4) },
              ]}
            />

            <SmartSlider
              label="Plazo de la hipoteca"
              value={input.years}
              onChange={(v) => update('years', v)}
              min={5}
              max={40}
              step={1}
              unit="años"
              glossaryId="sistema-frances"
              presets={[
                { label: '15 años', value: 15 },
                { label: '20 años', value: 20 },
                { label: '25 años', value: 25 },
                { label: '30 años', value: 30 },
              ]}
            />

            {(input.type === 'fixed' || input.type === 'mixed') && (
              <SmartSlider
                label={input.type === 'fixed' ? 'Interés fijo (TIN anual)' : 'TIN durante el tramo fijo'}
                value={input.fixedTinPct}
                onChange={(v) => update('fixedTinPct', v)}
                min={1.0}
                max={7.0}
                step={0.05}
                unit="%"
                glossaryId="tin"
                presets={[
                  { label: '2,40%', value: 2.4 },
                  { label: '2,90%', value: 2.9 },
                  { label: '3,40%', value: 3.4 },
                ]}
              />
            )}

            {input.type === 'mixed' && (
              <SmartSlider
                label="Duración del tramo fijo inicial"
                value={input.mixedFixedYears}
                onChange={(v) => update('mixedFixedYears', v)}
                min={2}
                max={Math.max(3, input.years - 2)}
                step={1}
                unit="años"
                presets={[
                  { label: '3 años', value: 3 },
                  { label: '5 años', value: 5 },
                  { label: '10 años', value: 10 },
                ]}
              />
            )}

            {(input.type === 'variable' || input.type === 'mixed') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <SmartSlider
                  label="Euríbor estimado"
                  value={input.euriborPct}
                  onChange={(v) => update('euriborPct', v)}
                  min={0}
                  max={6}
                  step={0.1}
                  unit="%"
                  glossaryId="euribor"
                />
                <SmartSlider
                  label="Diferencial del banco"
                  value={input.spreadPct}
                  onChange={(v) => update('spreadPct', v)}
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  unit="%"
                  glossaryId="diferencial"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Impuestos, seguros vinculados e ingresos
              </h2>
              <ConceptBadge glossaryId="gastos-compra" label="Impuestos" compact />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  Tipo de vivienda
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={input.propertyType === 'second_hand'}
                    onClick={() => update('propertyType', 'second_hand')}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      input.propertyType === 'second_hand'
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    2ª Mano (ITP)
                  </button>
                  <button
                    type="button"
                    aria-pressed={input.propertyType === 'new_build'}
                    onClick={() => update('propertyType', 'new_build')}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      input.propertyType === 'new_build'
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    Obra Nueva (IVA)
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="mortgage-region-select"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Comunidad Autónoma
                </label>
                <select
                  id="mortgage-region-select"
                  value={input.regionId}
                  onChange={(e) => update('regionId', e.target.value)}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SPAIN_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (ITP {r.itpPct}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <SmartSlider
              label="Coste anual seguros/vinculaciones del banco"
              value={input.annualLinkedCosts}
              onChange={(v) => update('annualLinkedCosts', v)}
              min={0}
              max={2000}
              step={50}
              unit="€/año"
              glossaryId="vinculaciones"
              hint="Se incluye en el cálculo de la TAE"
            />

            <SmartSlider
              label="Comisión de apertura"
              value={input.openingFeePct}
              onChange={(v) => update('openingFeePct', v)}
              min={0}
              max={2.0}
              step={0.1}
              unit="%"
              glossaryId="comision-apertura"
            />

            <SmartSlider
              label="Ingresos netos mensuales del hogar"
              value={input.monthlyNetIncome}
              onChange={(v) => update('monthlyNetIncome', v)}
              min={1000}
              max={10000}
              step={100}
              unit="€/mes"
              glossaryId="tasa-esfuerzo"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5 lg:sticky lg:top-20">
          <div className="rounded-3xl bg-gradient-to-br from-teal-50 via-white to-white dark:from-teal-950/50 dark:via-slate-900 dark:to-slate-900 border border-teal-200/80 dark:border-teal-800/70 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {input.type === 'mixed'
                    ? `Cuota tramo fijo (primeros ${result.effectiveMixedFixedYears} años)`
                    : 'Cuota mensual estimada'}
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {formatEur(result.initialMonthlyPayment)}
                  <span className="text-base font-sans font-semibold text-slate-600 dark:text-slate-400">/mes</span>
                </p>
                {input.type === 'mixed' && result.variablePhaseMonthlyPayment !== null && (
                  <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 mt-1">
                    Después (tramo variable al {formatPct(result.variableTinPct ?? 0)}):{' '}
                    <span className="font-mono">{formatEur(result.variablePhaseMonthlyPayment)}/mes</span>
                  </p>
                )}
              </div>

              <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${effortTone.cls}`}>
                Esfuerzo {result.effortRatioPct.toFixed(1)}% · {effortTone.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">TIN inicial</span>
                  <ConceptBadge glossaryId="tin" label="?" compact />
                </div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatPct(result.initialTinPct)}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Solo tipo base</p>
              </div>

              <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                    TAE estimada
                  </span>
                  <ConceptBadge glossaryId="tae" label="?" compact />
                </div>
                <p className="text-xl font-extrabold font-mono text-indigo-900 dark:text-indigo-200 mt-1">
                  {formatPct(result.estimatedTaePct)}
                </p>
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                  Úsala para comparar bancos
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Hipoteca solicitada</p>
                <p className="font-mono font-extrabold text-slate-900 dark:text-white">{formatEur(result.loanAmount)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Intereses totales</p>
                <p className="font-mono font-extrabold text-amber-700 dark:text-amber-400">{formatEur(result.totalInterest)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Impuestos y gastos compra</p>
                <p className="font-mono font-extrabold text-slate-900 dark:text-white">{formatEur(result.totalBuyingExpenses)}</p>
              </div>
            </div>

            {(result.ltvPct > 80 || result.savingsShortfall > 0) && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  {result.savingsShortfall > 0 ? (
                    <p>
                      <strong>Te faltan {formatEur(result.savingsShortfall)} solo para cubrir impuestos y gastos de compra</strong> ({formatEur(result.totalBuyingExpenses)}). El banco no suele financiar estos gastos.
                    </p>
                  ) : (
                    <p>
                      <strong>Financiación del {result.ltvPct.toFixed(1)}% (superior al 80% estándar):</strong> Necesitarías aprox. <strong>{formatEur(result.totalInitialCashNeeded)}</strong> ahorrados (20% entrada + gastos) para una hipoteca estándar sin aval.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>En palabras claras:</strong> Por cada 100 € que te presta el banco acabarás pagando{' '}
                <strong className="text-slate-900 dark:text-white">{per100Bank} €</strong> (sumando intereses, apertura y seguros vinculados). Además, al comprar desembolsas{' '}
                <strong>{formatEur(result.taxesAmount)}</strong> en impuestos y <strong>{formatEur(result.otherBuyingCosts)}</strong> en notaría, registro y tasación.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="no-print w-full py-3 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Scale className="w-4 h-4" />
              + Añadir esta hipoteca para comparar con otro banco
            </button>
          </div>

          {input.type !== 'fixed' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-rose-500" />
                  Test de estrés: ¿qué pasa si cambia el Euríbor?
                </h3>
                <ConceptBadge glossaryId="euribor" compact />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {result.stressScenarios.map((sc) => (
                  <div
                    key={sc.label}
                    className={`rounded-xl p-3 border text-xs ${
                      sc.euriborDelta > 0
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                        : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                    }`}
                  >
                    <p className="font-bold text-slate-700 dark:text-slate-200">{sc.label}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">Euríbor al {formatPct(sc.newEuriborPct)}</p>
                    <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white mt-1">
                      {formatEur(sc.newMonthlyPayment)}/mes
                    </p>
                    <p
                      className={`font-mono font-bold text-[11px] ${
                        sc.monthlyDiff > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {sc.monthlyDiff >= 0 ? '+' : ''}
                      {formatEur(sc.monthlyDiff)}/mes
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.loanAmount > 5000 && input.years > 2 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Simulador interactivo de amortización anticipada
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mueve el importe y el año para ver por qué amortizar pronto ahorra mucho más.
                  </p>
                </div>
                <ConceptBadge glossaryId="amortizacion-anticipada" label="¿Cuota o plazo?" compact />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SmartSlider
                  label="Importe extra a amortizar"
                  value={earlyExtraAmount}
                  onChange={setEarlyExtraAmount}
                  min={2000}
                  max={Math.min(100000, Math.max(10000, Math.round(result.loanAmount * 0.5)))}
                  step={1000}
                  unit="€"
                  presets={[
                    { label: '5k €', value: 5000 },
                    { label: '10k €', value: 10000 },
                    { label: '20k €', value: 20000 },
                  ]}
                />
                <SmartSlider
                  label="Año en que amortizas"
                  value={Math.min(earlyAtYear, Math.max(1, input.years - 1))}
                  onChange={setEarlyAtYear}
                  min={1}
                  max={Math.max(2, input.years - 1)}
                  step={1}
                  unit="año"
                  hint={`Saldo al inicio del año ${earlyRepayment.atYear}: ${formatEur(earlyRepayment.remainingBalanceAtYear)}`}
                  presets={Array.from(
                    new Map(
                      [
                        { label: 'Año 2', value: Math.min(2, Math.max(1, input.years - 1)) },
                        { label: 'Año 5', value: Math.min(5, Math.max(1, input.years - 1)) },
                        { label: 'Año 10', value: Math.min(10, Math.max(1, input.years - 1)) },
                      ].map((p) => [p.value, { label: `Año ${p.value}`, value: p.value }])
                    ).values()
                  )}
                />
              </div>

              {earlyRepayment.extraAmount > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-1">
                    <p className="font-extrabold text-slate-800 dark:text-slate-100">
                      Opción A · Reducir cuota
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      Tu cuota baja a{' '}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {formatEur(earlyRepayment.reduceQuotaNewPayment)}/mes
                      </strong>{' '}
                      (−{formatEur(earlyRepayment.reduceQuotaMonthlySavings)}/mes)
                    </p>
                    <p className="text-teal-700 dark:text-teal-300 font-bold">
                      Ahorras {formatEur(earlyRepayment.reduceQuotaInterestSaved)} en intereses
                    </p>
                  </div>
                  <div className="rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 p-3.5 space-y-1">
                    <p className="font-extrabold text-teal-900 dark:text-teal-200">
                      Opción B · Reducir plazo (más ahorro)
                    </p>
                    <p className="text-teal-800 dark:text-teal-300">
                      Te quitas{' '}
                      <strong className="font-mono">
                        {earlyRepayment.reduceTermMonthsSaved} meses
                      </strong>{' '}
                      ({(earlyRepayment.reduceTermMonthsSaved / 12).toFixed(1)} años)
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-300 font-extrabold">
                      Ahorras {formatEur(earlyRepayment.reduceTermInterestSaved)} en intereses
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 print-break-inside-avoid">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Evolución anual: Capital amortizado vs Intereses pagados
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Observa el efecto del sistema francés: los primeros años pagas más intereses y con el tiempo se invierte.
            </p>
          </div>
          <ConceptBadge glossaryId="sistema-frances" label="¿Por qué ocurre esto?" />
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
              <XAxis dataKey="year" tick={chartTheme.axisTick} interval="preserveStartEnd" />
              <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k €`} tick={chartTheme.axisTick} />
              <Tooltip
                contentStyle={chartTheme.tooltipContentStyle}
                labelStyle={chartTheme.tooltipLabelStyle}
                itemStyle={chartTheme.tooltipItemStyle}
                formatter={(val: number) => formatEur(val)}
              />
              <Legend />
              <Area type="monotone" dataKey="Capital" stackId="1" stroke="#0f766e" fill="#14b8a6" fillOpacity={0.7} />
              <Area type="monotone" dataKey="Intereses" stackId="1" stroke="#d97706" fill="#f59e0b" fillOpacity={0.65} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          aria-expanded={showTable}
          onClick={() => setShowTable((s) => !s)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Cuadro de amortización anual completo ({result.yearlySchedule.length} años)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Despliega para ver cuánto reduces de deuda y cuánto pagas en intereses cada año.
            </p>
          </div>
          {showTable ? <ChevronUp className="w-5 h-5 text-slate-600 dark:text-slate-400" aria-hidden="true" /> : <ChevronDown className="w-5 h-5 text-slate-600 dark:text-slate-400" aria-hidden="true" />}
        </button>

        {showTable && (
          <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800 print-expand">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400">
                  <th scope="col" className="p-3 font-bold">Año</th>
                  <th scope="col" className="p-3 font-bold">TIN aplicado</th>
                  <th scope="col" className="p-3 font-bold">Cuota mes</th>
                  <th scope="col" className="p-3 font-bold">Capital año</th>
                  <th scope="col" className="p-3 font-bold">Intereses año</th>
                  <th scope="col" className="p-3 font-bold">Deuda pendiente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {result.yearlySchedule.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-bold text-slate-700 dark:text-slate-200">Año {row.year}</td>
                    <td className="p-3">{formatPct(row.tinAppliedPct)}</td>
                    <td className="p-3">{formatEur(row.monthlyPayment)}</td>
                    <td className="p-3 text-teal-800 dark:text-teal-400">{formatEur(row.annualPrincipal)}</td>
                    <td className="p-3 text-amber-700 dark:text-amber-400">{formatEur(row.annualInterest)}</td>
                    <td className="p-3 font-semibold">{formatEur(row.endingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddToCompareModal
        open={compareModalOpen}
        defaultName={defaultCompareName}
        subtitle={`Cuota ${formatEur(result.initialMonthlyPayment)}/mes · TAE ${formatPct(result.estimatedTaePct)}`}
        onClose={() => setCompareModalOpen(false)}
        onConfirm={handleConfirmCompare}
      />
    </div>
  );
};
