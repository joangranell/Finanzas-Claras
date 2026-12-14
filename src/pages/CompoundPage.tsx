import React, { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Lightbulb, Scale, Sparkles } from 'lucide-react';
import { calculateCompound, CompoundInput } from '../engines/compound';
import { useApp } from '../store/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  formatEur,
  formatPct,
  getParamNumber,
  readShareParams,
  shareSimulation,
} from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';
import { AddToCompareModal } from '../components/ui/AddToCompareModal';

const DEFAULTS: CompoundInput = {
  initialAmount: 5000,
  monthlyContribution: 250,
  annualReturnPct: 7.0,
  years: 20,
  annualInflationPct: 2.5,
};

export const CompoundPage: React.FC = () => {
  const { addScenario, showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<CompoundInput>(() => {
    const sp = readShareParams('compuesto');
    if (!sp) return DEFAULTS;
    return {
      initialAmount: getParamNumber(sp, 'init', DEFAULTS.initialAmount, 0, 5000000),
      monthlyContribution: getParamNumber(sp, 'mon', DEFAULTS.monthlyContribution, 0, 50000),
      annualReturnPct: getParamNumber(sp, 'ret', DEFAULTS.annualReturnPct, 0, 30),
      years: getParamNumber(sp, 'yrs', DEFAULTS.years, 1, 50),
      annualInflationPct: getParamNumber(sp, 'inf', DEFAULTS.annualInflationPct, 0, 15),
    };
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<CompoundInput | null>(null);

  const update = <K extends keyof CompoundInput>(key: K, val: CompoundInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: CompoundInput) => CompoundInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculateCompound(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'compuesto',
      {
        init: input.initialAmount,
        mon: input.monthlyContribution,
        ret: input.annualReturnPct,
        yrs: input.years,
        inf: input.annualInflationPct,
      },
      showToast
    );

  const chartData = result.yearlySchedule.map((r) => ({
    year: `Año ${r.year}`,
    'Aportado por ti': Math.round(r.totalContributed),
    'Interés compuesto': Math.round(r.interestEarned),
    'Valor real (hoy)': Math.round(r.realBalance),
  }));

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Ahorro e Inversión · Largo plazo"
        title="Simulador de Interés Compuesto y Ahorro"
        description="Comprueba el efecto bola de nieve del tiempo y las aportaciones periódicas, viendo cuánto vale tu dinero hoy tras descontar la inflación."
        onShare={handleShare}
        onAddCompare={() => setCompareOpen(true)}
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
            id: 'plus100',
            label: '¿Y si aporto +100 €/mes?',
            apply: () => applyWhatIf((p) => ({ ...p, monthlyContribution: p.monthlyContribution + 100 })),
          },
          {
            id: 'plus10yrs',
            label: '¿Y si empiezo 10 años antes?',
            apply: () => applyWhatIf((p) => ({ ...p, years: Math.min(45, p.years + 10) })),
          },
          {
            id: 'noInvest',
            label: '¿Y si lo dejo en cuenta al 0%?',
            apply: () => applyWhatIf((p) => ({ ...p, annualReturnPct: 0 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
          <SmartSlider
            label="Ahorro inicial"
            value={input.initialAmount}
            onChange={(v) => update('initialAmount', v)}
            min={0}
            max={100000}
            step={1000}
            unit="€"
            presets={[
              { label: '0 €', value: 0 },
              { label: '5.000 €', value: 5000 },
              { label: '20.000 €', value: 20000 },
            ]}
          />
          <SmartSlider
            label="Aportación mensual"
            value={input.monthlyContribution}
            onChange={(v) => update('monthlyContribution', v)}
            min={0}
            max={2500}
            step={25}
            unit="€/mes"
            presets={[
              { label: '100 €', value: 100 },
              { label: '250 €', value: 250 },
              { label: '500 €', value: 500 },
              { label: '1.000 €', value: 1000 },
            ]}
          />
          <SmartSlider
            label="Rentabilidad anual esperada"
            value={input.annualReturnPct}
            onChange={(v) => update('annualReturnPct', v)}
            min={0}
            max={14}
            step={0.5}
            unit="%"
            glossaryId="interes-compuesto"
            presets={[
              { label: 'Cuenta 2%', value: 2 },
              { label: 'Mixto 5%', value: 5 },
              { label: 'Indexado 7%', value: 7 },
              { label: '10%', value: 10 },
            ]}
          />
          <SmartSlider
            label="Horizonte temporal"
            value={input.years}
            onChange={(v) => update('years', v)}
            min={1}
            max={45}
            step={1}
            unit="años"
            presets={[
              { label: '10 años', value: 10 },
              { label: '20 años', value: 20 },
              { label: '30 años', value: 30 },
            ]}
          />
          <SmartSlider
            label="Inflación anual estimada"
            value={input.annualInflationPct}
            onChange={(v) => update('annualInflationPct', v)}
            min={0}
            max={6}
            step={0.25}
            unit="%"
            glossaryId="inflacion"
          />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Saldo final tras {input.years} años (nominal)
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatEur(result.finalNominalBalance)}
                </p>
              </div>
              {result.ruleOf72Years && (
                <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-right">
                  <div className="flex items-center gap-1 justify-end">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-[11px] font-bold text-slate-500">Regla del 72</span>
                  </div>
                  <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 font-mono">
                    Duplica cada {result.ruleOf72Years.toFixed(1)} años
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Dinero aportado por ti</p>
                <p className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                  {formatEur(result.totalContributed)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-3.5">
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">Ganancia por intereses</p>
                <p className="text-lg font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
                  +{formatEur(result.totalInterestEarned)}
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {result.interestSharePct.toFixed(0)}% del total
                </p>
              </div>
              <div className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300">Poder adquisitivo hoy</p>
                  <ConceptBadge glossaryId="inflacion" label="?" compact />
                </div>
                <p className="text-lg font-extrabold font-mono text-indigo-900 dark:text-indigo-200">
                  {formatEur(result.finalRealBalance)}
                </p>
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400">
                  Descontando {formatPct(input.annualInflationPct, 1)}/año
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>En palabras claras:</strong> Multiplicas tu esfuerzo de ahorro por{' '}
                <strong>{result.multiplier.toFixed(2)}×</strong>. Si dejaras ese mismo dinero parado al 0%, con una inflación del{' '}
                {formatPct(input.annualInflationPct, 1)} perdería poder adquisitivo cada año.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="no-print w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <Scale className="w-4 h-4" />
              + Añadir este plan para comparar
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 print-break-inside-avoid">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
              Crecimiento del capital: aportado, intereses y valor real (descontando inflación)
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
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
                  <Area type="monotone" dataKey="Aportado por ti" stackId="1" stroke="#0f766e" fill="#0f766e" fillOpacity={0.65} />
                  <Area type="monotone" dataKey="Interés compuesto" stackId="1" stroke="#10b981" fill="#34d399" fillOpacity={0.7} />
                  <Line type="monotone" dataKey="Valor real (hoy)" stroke="#6366f1" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <AddToCompareModal
        open={compareOpen}
        defaultName={`Ahorro ${formatEur(input.monthlyContribution)}/mes al ${input.annualReturnPct}% (${input.years}a)`}
        subtitle={`Saldo final ${formatEur(result.finalNominalBalance)}`}
        onClose={() => setCompareOpen(false)}
        onConfirm={(customName) =>
          addScenario({
            category: 'compuesto',
            name: customName,
            subtitle: `${formatEur(input.initialAmount)} + ${formatEur(input.monthlyContribution)}/mes · ${input.years} años`,
            metrics: [
              { key: 'contributed', label: 'Total aportado', value: result.totalContributed, formatted: formatEur(result.totalContributed), better: 'neutral' },
              { key: 'interest', label: 'Intereses ganados', value: result.totalInterestEarned, formatted: formatEur(result.totalInterestEarned), better: 'higher', glossaryId: 'interes-compuesto' },
              { key: 'finalNominal', label: 'Saldo final (nominal)', value: result.finalNominalBalance, formatted: formatEur(result.finalNominalBalance), better: 'higher' },
              { key: 'finalReal', label: 'Poder adquisitivo real', value: result.finalRealBalance, formatted: formatEur(result.finalRealBalance), better: 'higher', glossaryId: 'inflacion' },
            ],
            chartValues: {
              primaryLabel: 'Aportado',
              primaryValue: result.totalContributed,
              secondaryLabel: 'Intereses ganados',
              secondaryValue: result.totalInterestEarned,
            },
            highlightNote: `Multiplicador ${result.multiplier.toFixed(2)}× (${result.interestSharePct.toFixed(0)}% del total son intereses).`,
          })
        }
      />
    </div>
  );
};
