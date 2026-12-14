import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AlertTriangle, CheckCircle2, HeartPulse, ShieldCheck } from 'lucide-react';
import { calculateDebtCapacity, DebtCapacityInput } from '../engines/debtCapacity';
import { useApp } from '../store/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { formatEur, getParamNumber, readShareParams, shareSimulation } from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';

const DEFAULTS: DebtCapacityInput = {
  monthlyNetIncome: 2800,
  fixedEssentials: 1050,
  existingDebtsMonthly: 200,
  currentSavings: 9000,
  referenceMortgageTinPct: 3.0,
  referenceMortgageYears: 25,
};

export const DebtCapacityPage: React.FC = () => {
  const { showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<DebtCapacityInput>(() => {
    const sp = readShareParams('endeudamiento');
    if (!sp) return DEFAULTS;
    return {
      monthlyNetIncome: getParamNumber(sp, 'inc', DEFAULTS.monthlyNetIncome, 0, 100000),
      fixedEssentials: getParamNumber(sp, 'fix', DEFAULTS.fixedEssentials, 0, 100000),
      existingDebtsMonthly: getParamNumber(sp, 'deb', DEFAULTS.existingDebtsMonthly, 0, 50000),
      currentSavings: getParamNumber(sp, 'sav', DEFAULTS.currentSavings, 0, 5000000),
      referenceMortgageTinPct: getParamNumber(sp, 'tin', DEFAULTS.referenceMortgageTinPct, 0, 20),
      referenceMortgageYears: getParamNumber(sp, 'yrs', DEFAULTS.referenceMortgageYears, 5, 40),
    };
  });
  const [snapshot, setSnapshot] = useState<DebtCapacityInput | null>(null);

  const update = <K extends keyof DebtCapacityInput>(key: K, val: DebtCapacityInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: DebtCapacityInput) => DebtCapacityInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculateDebtCapacity(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'endeudamiento',
      {
        inc: input.monthlyNetIncome,
        fix: input.fixedEssentials,
        deb: input.existingDebtsMonthly,
        sav: input.currentSavings,
        tin: input.referenceMortgageTinPct,
        yrs: input.referenceMortgageYears,
      },
      showToast
    );

  const pie503020 = [
    { name: '50% Necesidades', value: Math.round(result.rule50Needs), color: '#0f766e' },
    { name: '30% Ocio y deseos', value: Math.round(result.rule30Wants), color: '#6366f1' },
    { name: '20% Ahorro e inversión', value: Math.round(result.rule20Savings), color: '#10b981' },
  ];

  const statusMeta =
    result.healthStatus === 'healthy'
      ? { label: 'Salud financiera sólida', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300', icon: <CheckCircle2 className="w-4 h-4" /> }
      : result.healthStatus === 'caution'
        ? { label: 'Zona de precaución', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', icon: <AlertTriangle className="w-4 h-4" /> }
        : { label: 'Endeudamiento / gastos altos', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300', icon: <AlertTriangle className="w-4 h-4" /> };

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Salud Financiera · Regla 50/30/20"
        title="Capacidad de Endeudamiento y Salud Financiera"
        description="Antes de pedir una hipoteca o un préstamo personal, descubre cuál es tu cuota máxima segura, cómo repartir tus ingresos y si tu colchón de emergencia es suficiente."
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
            id: 'clearDebt',
            label: '¿Y si liquido mis préstamos actuales (0 €)?',
            apply: () => applyWhatIf((p) => ({ ...p, existingDebtsMonthly: 0 })),
          },
          {
            id: 'partner',
            label: '¿Y si sumamos ingresos en pareja (+1.800 €)?',
            apply: () => applyWhatIf((p) => ({ ...p, monthlyNetIncome: p.monthlyNetIncome + 1800 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
          <SmartSlider
            label="Ingresos netos mensuales del hogar"
            value={input.monthlyNetIncome}
            onChange={(v) => update('monthlyNetIncome', v)}
            min={900}
            max={12000}
            step={100}
            unit="€/mes"
            presets={[
              { label: '1.800 €', value: 1800 },
              { label: '2.800 €', value: 2800 },
              { label: '4.200 €', value: 4200 },
            ]}
          />
          <SmartSlider
            label="Gastos fijos esenciales (comida, luz, transporte...)"
            value={input.fixedEssentials}
            onChange={(v) => update('fixedEssentials', v)}
            min={300}
            max={6000}
            step={50}
            unit="€/mes"
          />
          <SmartSlider
            label="Cuotas de deudas actuales (coche, tarjetas, otros)"
            value={input.existingDebtsMonthly}
            onChange={(v) => update('existingDebtsMonthly', v)}
            min={0}
            max={3000}
            step={50}
            unit="€/mes"
            glossaryId="tasa-esfuerzo"
          />
          <SmartSlider
            label="Ahorro líquido actual (colchón)"
            value={input.currentSavings}
            onChange={(v) => update('currentSavings', v)}
            min={0}
            max={80000}
            step={500}
            unit="€"
          />
          <SmartSlider
            label="TIN orientativo si pidieras hipoteca (25 años)"
            value={input.referenceMortgageTinPct}
            onChange={(v) => update('referenceMortgageTinPct', v)}
            min={1.5}
            max={6.0}
            step={0.1}
            unit="%"
          />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-rose-50/70 via-white to-white dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900 border border-rose-200/80 dark:border-rose-900/70 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  Cuota nueva recomendada (regla prudente del 30%)
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatEur(result.availableNewQuotaSafe)}
                  <span className="text-base font-sans font-semibold text-slate-600 dark:text-slate-400">/mes</span>
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Tope máximo (35%): <strong className="font-mono text-slate-800 dark:text-slate-200">{formatEur(result.availableNewQuotaMax)}/mes</strong>
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${statusMeta.cls}`}>
                {statusMeta.icon}
                {statusMeta.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400">
                  <HeartPulse className="w-4 h-4" />
                  Hipoteca máxima orientativa (cuota segura)
                </div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                  {formatEur(result.estimatedMaxMortgageSafe)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Calculado a {input.referenceMortgageYears} años al {input.referenceMortgageTinPct}% TIN
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-400">
                  <ShieldCheck className="w-4 h-4" />
                  Fondo de emergencia (3 a 6 meses)
                </div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                  {result.emergencyFundMonthsCovered.toFixed(1)} meses cubiertos
                </p>
                <p className="text-[11px] text-slate-500">
                  Objetivo: entre {formatEur(result.emergencyFundTargetMin)} y {formatEur(result.emergencyFundTargetIdeal)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Tu presupuesto mensual ideal según la Regla 50 / 30 / 20
              </h3>
              <ConceptBadge glossaryId="regla-50-30-20" compact />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie503020} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={3}>
                      {pie503020.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={chartTheme.tooltipContentStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      formatter={(val: number) => `${formatEur(val)}/mes`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 text-xs">
                {pie503020.map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <strong className="font-mono text-sm text-slate-900 dark:text-white">
                      {formatEur(item.value)}/mes
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
