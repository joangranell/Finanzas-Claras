import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Scale,
  TrendingDown,
} from 'lucide-react';
import { calculatePersonalLoan, PersonalLoanInput } from '../engines/personalLoan';
import { useApp } from '../store/AppContext';
import {
  formatEur,
  formatPct,
  getParamNumber,
  readShareParams,
  shareSimulation,
} from '../utils/format';
import { useChartTheme } from '../hooks/useChartTheme';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';
import { AddToCompareModal } from '../components/ui/AddToCompareModal';

const DEFAULTS: PersonalLoanInput = {
  amount: 15000,
  months: 60,
  tinPct: 6.5,
  openingFeePct: 1.5,
  studyFeeEur: 0,
  annualInsuranceEur: 120,
  monthlyNetIncome: 2100,
};

const PURPOSES = [
  { id: 'coche', label: '🚗 Coche', amount: 18000, months: 72, tinPct: 6.9, openingFeePct: 1.5 },
  { id: 'reforma', label: '🛠️ Reforma hogar', amount: 25000, months: 84, tinPct: 5.9, openingFeePct: 1.0 },
  { id: 'estudios', label: '🎓 Máster / Estudios', amount: 10000, months: 48, tinPct: 5.2, openingFeePct: 0 },
  { id: 'cero', label: '⚠️ Trampa 0% TIN + comisión', amount: 6000, months: 24, tinPct: 0, openingFeePct: 4.5 },
];

export const LoanPage: React.FC = () => {
  const { addScenario, showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<PersonalLoanInput>(() => {
    const sp = readShareParams('prestamo');
    if (!sp) return DEFAULTS;
    return {
      amount: getParamNumber(sp, 'amt', DEFAULTS.amount, 0, 500000),
      months: getParamNumber(sp, 'm', DEFAULTS.months, 1, 360),
      tinPct: getParamNumber(sp, 'tin', DEFAULTS.tinPct, 0, 40),
      openingFeePct: getParamNumber(sp, 'open', DEFAULTS.openingFeePct, 0, 20),
      studyFeeEur: getParamNumber(sp, 'study', DEFAULTS.studyFeeEur, 0, 5000),
      annualInsuranceEur: getParamNumber(sp, 'ins', DEFAULTS.annualInsuranceEur, 0, 5000),
      monthlyNetIncome: getParamNumber(sp, 'inc', DEFAULTS.monthlyNetIncome, 0, 100000),
    };
  });
  const [showTable, setShowTable] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [snapshotBeforeWhatIf, setSnapshotBeforeWhatIf] = useState<PersonalLoanInput | null>(null);

  const update = <K extends keyof PersonalLoanInput>(key: K, val: PersonalLoanInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const result = useMemo(() => calculatePersonalLoan(input), [input]);

  const applyWhatIf = (fn: (prev: PersonalLoanInput) => PersonalLoanInput) => {
    if (!snapshotBeforeWhatIf) setSnapshotBeforeWhatIf(input);
    setInput((prev) => fn(prev));
  };

  const handleShare = () =>
    shareSimulation(
      'prestamo',
      {
        amt: input.amount,
        m: input.months,
        tin: input.tinPct,
        open: input.openingFeePct,
        study: input.studyFeeEur,
        ins: input.annualInsuranceEur,
        inc: input.monthlyNetIncome,
      },
      showToast
    );

  const defaultCompareName = `Préstamo ${formatEur(input.amount)} · TAE ${formatPct(result.taePct)}`;

  const handleConfirmCompare = (customName: string) => {
    addScenario({
      category: 'prestamo',
      name: customName,
      subtitle: `${formatEur(input.amount)} a ${input.months} meses`,
      metrics: [
        {
          key: 'monthly',
          label: 'Cuota mensual',
          value: result.monthlyPayment,
          formatted: `${formatEur(result.monthlyPayment, 2)}/mes`,
          better: 'lower',
        },
        {
          key: 'tin',
          label: 'TIN nominal',
          value: result.tinPct,
          formatted: formatPct(result.tinPct),
          better: 'lower',
          glossaryId: 'tin',
        },
        {
          key: 'tae',
          label: 'TAE real (para comparar)',
          value: result.taePct,
          formatted: formatPct(result.taePct),
          better: 'lower',
          glossaryId: 'tae',
        },
        {
          key: 'surcharge',
          label: 'Sobrecoste (intereses + comisiones)',
          value: result.surchargeEur,
          formatted: `${formatEur(result.surchargeEur)} (+${result.surchargePct.toFixed(1)}%)`,
          better: 'lower',
        },
        {
          key: 'totalCost',
          label: 'Total a devolver',
          value: result.totalPaid,
          formatted: formatEur(result.totalPaid),
          better: 'lower',
        },
      ],
      chartValues: {
        primaryLabel: 'Capital solicitado',
        primaryValue: input.amount,
        secondaryLabel: 'Intereses y comisiones',
        secondaryValue: result.surchargeEur,
      },
      highlightNote: `Pagas un ${result.surchargePct.toFixed(1)}% extra sobre el precio al contado. Esfuerzo del ${result.effortRatioPct.toFixed(1)}% de tus ingresos.`,
    });
  };

  const pieData = [
    { name: 'Capital solicitado', value: Math.round(input.amount), color: '#0f766e' },
    { name: 'Intereses', value: Math.round(result.totalInterest), color: '#f59e0b' },
    { name: 'Comisiones y seguros', value: Math.round(result.totalFeesAndInsurance), color: '#6366f1' },
  ].filter((d) => d.value > 0);

  const effortTone =
    result.effortRatioPct <= 20
      ? { label: 'Cómodo (≤ 20%)', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' }
      : result.effortRatioPct <= 35
        ? { label: 'Moderado (20–35%)', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' }
        : { label: 'Riesgo alto (> 35%)', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' };

  const taeTinGap = result.taePct - result.tinPct;

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Simulador Core · Consumo"
        title="Simulador de Préstamo Personal"
        description="Calcula tu cuota mensual y descubre la TAE real (sumando apertura, estudio y seguros) para comprobar cuánto te cuesta de verdad financiar una compra."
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
            id: 'shorter12',
            label: '¿Y si acorto 1 año el plazo?',
            apply: () => applyWhatIf((p) => ({ ...p, months: Math.max(6, p.months - 12) })),
          },
          {
            id: 'noFees',
            label: '¿Y si consigo 0% apertura y sin seguro?',
            apply: () =>
              applyWhatIf((p) => ({ ...p, openingFeePct: 0, studyFeeEur: 0, annualInsuranceEur: 0 })),
          },
          {
            id: 'lessAmount',
            label: '¿Y si ahorro 3.000 € antes de pedirlo?',
            apply: () => applyWhatIf((p) => ({ ...p, amount: Math.max(1000, p.amount - 3000) })),
          },
          {
            id: 'zeroTinTrap',
            label: 'Ver "trampa" del 0% TIN con 4% apertura',
            apply: () =>
              applyWhatIf((p) => ({
                ...p,
                tinPct: 0,
                openingFeePct: 4,
                months: 18,
                annualInsuranceEur: 0,
              })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* INPUTS */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Ajuste rápido por finalidad
              </p>
              <div className="flex flex-wrap gap-2">
                {PURPOSES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setInput((prev) => ({
                        ...prev,
                        amount: p.amount,
                        months: p.months,
                        tinPct: p.tinPct,
                        openingFeePct: p.openingFeePct,
                      }))
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <SmartSlider
              label="Importe que solicitas"
              value={input.amount}
              onChange={(v) => update('amount', v)}
              min={1000}
              max={75000}
              step={500}
              unit="€"
              presets={[
                { label: '5.000 €', value: 5000 },
                { label: '15.000 €', value: 15000 },
                { label: '25.000 €', value: 25000 },
                { label: '40.000 €', value: 40000 },
              ]}
            />

            <SmartSlider
              label="Plazo de devolución"
              value={input.months}
              onChange={(v) => update('months', v)}
              min={6}
              max={120}
              step={6}
              unit="meses"
              hint={`Equivale a ${(input.months / 12).toFixed(1)} años`}
              presets={[
                { label: '2 años', value: 24 },
                { label: '4 años', value: 48 },
                { label: '5 años', value: 60 },
                { label: '7 años', value: 84 },
              ]}
            />

            <SmartSlider
              label="Tipo de interés nominal (TIN anual)"
              value={input.tinPct}
              onChange={(v) => update('tinPct', v)}
              min={0}
              max={18}
              step={0.1}
              unit="%"
              glossaryId="tin"
              presets={[
                { label: '0% TIN', value: 0 },
                { label: '5,5%', value: 5.5 },
                { label: '7,5%', value: 7.5 },
                { label: '10,5%', value: 10.5 },
              ]}
            />
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Comisiones, seguros y capacidad de pago
              </h2>
              <ConceptBadge glossaryId="tae" label="¿Cómo afectan a la TAE?" compact />
            </div>

            <SmartSlider
              label="Comisión de apertura"
              value={input.openingFeePct}
              onChange={(v) => update('openingFeePct', v)}
              min={0}
              max={6}
              step={0.25}
              unit="%"
              glossaryId="comision-apertura"
              hint={`Importe inicial: ${formatEur(result.openingFeeEur)}`}
            />

            <SmartSlider
              label="Gastos de estudio (importe fijo)"
              value={input.studyFeeEur}
              onChange={(v) => update('studyFeeEur', v)}
              min={0}
              max={600}
              step={25}
              unit="€"
            />

            <SmartSlider
              label="Seguro vinculado al préstamo (anual)"
              value={input.annualInsuranceEur}
              onChange={(v) => update('annualInsuranceEur', v)}
              min={0}
              max={600}
              step={20}
              unit="€/año"
              glossaryId="vinculaciones"
            />

            <SmartSlider
              label="Tus ingresos netos mensuales"
              value={input.monthlyNetIncome}
              onChange={(v) => update('monthlyNetIncome', v)}
              min={800}
              max={8000}
              step={100}
              unit="€/mes"
              glossaryId="tasa-esfuerzo"
            />
          </div>
        </div>

        {/* RESULTS */}
        <div className="lg:col-span-6 space-y-5 lg:sticky lg:top-20">
          <div className="rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-white dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Cuota mensual fija
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {formatEur(result.monthlyPayment, 2)}
                  <span className="text-base font-sans font-semibold text-slate-600 dark:text-slate-400">/mes</span>
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${effortTone.cls}`}>
                Esfuerzo {result.effortRatioPct.toFixed(1)}% · {effortTone.label}
              </span>
            </div>

            {/* TIN vs TAE explicit comparison */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400">TIN (interés base)</span>
                  <ConceptBadge glossaryId="tin" label="?" compact />
                </div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatPct(result.tinPct)}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">No incluye comisiones</p>
              </div>

              <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                    TAE real (estándar)
                  </span>
                  <ConceptBadge glossaryId="tae" label="?" compact />
                </div>
                <p className="text-xl font-extrabold font-mono text-indigo-900 dark:text-indigo-200 mt-1">
                  {formatPct(result.taePct)}
                </p>
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                  {taeTinGap > 1
                    ? `+${taeTinGap.toFixed(2)} pts sobre TIN por costes extra`
                    : 'Incluye intereses + gastos'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Intereses</p>
                <p className="font-mono font-extrabold text-amber-700 dark:text-amber-400">
                  {formatEur(result.totalInterest)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Comisiones/seg.</p>
                <p className="font-mono font-extrabold text-indigo-700 dark:text-indigo-400">
                  {formatEur(result.totalFeesAndInsurance)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 col-span-2 sm:col-span-1">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Total a pagar</p>
                <p className="font-mono font-extrabold text-slate-900 dark:text-white">
                  {formatEur(result.totalPaid)}
                </p>
              </div>
            </div>

            {/* Human explanation */}
            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Sobrecoste real:</strong> Financiar {formatEur(input.amount)} en {input.months} meses te cuesta{' '}
                <strong className="text-slate-900 dark:text-white">{formatEur(result.surchargeEur)} extra</strong> — es decir,
                un <strong className="text-indigo-700 dark:text-indigo-300">+{result.surchargePct.toFixed(1)}%</strong> más
                caro que pagarlo al contado.
                {input.tinPct === 0 && result.taePct > 0.5 && (
                  <>
                    {' '}Fíjate en la <strong>TAE del {formatPct(result.taePct)}</strong>: aunque anuncie "0% TIN", las comisiones hacen que NO sea gratis.
                  </>
                )}
              </p>
            </div>

            {result.shorterTermComparison && (
              <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3.5 flex items-center gap-3 text-xs text-emerald-950 dark:text-emerald-200">
                <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <p>
                  Si acortas a <strong>{result.shorterTermComparison.shorterMonths} meses</strong> (1 año menos), tu cuota sube a{' '}
                  <strong className="font-mono">{formatEur(result.shorterTermComparison.newMonthlyPayment, 2)}/mes</strong>, pero ahorras{' '}
                  <strong className="font-mono">{formatEur(result.shorterTermComparison.interestSaved)}</strong> en intereses.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="no-print w-full py-3 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Scale className="w-4 h-4" />
              + Añadir este préstamo para comparar ofertas
            </button>
          </div>

          {/* Pie Chart */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-2">
              ¿A dónde va cada euro que pagas?
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={chartTheme.tooltipContentStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(val: number) => formatEur(val)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center flex-wrap gap-4 text-xs">
              {pieData.map((d) => (
                <span key={d.name} className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}: <strong className="font-mono">{formatEur(d.value)}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Monthly Schedule */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          aria-expanded={showTable}
          onClick={() => setShowTable((s) => !s)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Tabla de amortización mes a mes ({result.schedule.length} cuotas)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">Consulta cuánto capital amortizas y cuánto pagas de intereses en cada cuota.</p>
          </div>
          {showTable ? <ChevronUp className="w-5 h-5 text-slate-600 dark:text-slate-400" aria-hidden="true" /> : <ChevronDown className="w-5 h-5 text-slate-600 dark:text-slate-400" aria-hidden="true" />}
        </button>

        {showTable && (
          <div className="overflow-x-auto max-h-96 print-expand border-t border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950">
                <tr className="text-slate-600 dark:text-slate-400">
                  <th scope="col" className="p-3 font-bold">Mes</th>
                  <th scope="col" className="p-3 font-bold">Cuota</th>
                  <th scope="col" className="p-3 font-bold">Capital</th>
                  <th scope="col" className="p-3 font-bold">Intereses</th>
                  <th scope="col" className="p-3 font-bold">Pendiente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {result.schedule.map((row) => (
                  <tr key={row.month}>
                    <td className="p-3 font-bold">Mes {row.month}</td>
                    <td className="p-3">{formatEur(row.payment, 2)}</td>
                    <td className="p-3 text-teal-800 dark:text-teal-400">{formatEur(row.principal, 2)}</td>
                    <td className="p-3 text-amber-700 dark:text-amber-400">{formatEur(row.interest, 2)}</td>
                    <td className="p-3">{formatEur(row.endingBalance, 2)}</td>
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
        subtitle={`Cuota ${formatEur(result.monthlyPayment, 2)}/mes · Sobrecoste ${formatEur(result.surchargeEur)}`}
        onClose={() => setCompareModalOpen(false)}
        onConfirm={handleConfirmCompare}
      />
    </div>
  );
};
