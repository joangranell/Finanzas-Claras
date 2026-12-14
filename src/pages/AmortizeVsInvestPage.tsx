import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Lightbulb } from 'lucide-react';
import {
  AmortizeVsInvestInput,
  calculateAmortizeVsInvest,
} from '../engines/amortizeVsInvest';
import { useApp } from '../store/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { formatEur, formatPct, getParamNumber, readShareParams, shareSimulation } from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';

const DEFAULTS: AmortizeVsInvestInput = {
  lumpSum: 15000,
  remainingMortgage: 150000,
  remainingYears: 18,
  mortgageTinPct: 2.9,
  earlyRepaymentFeePct: 0,
  expectedGrossReturnPct: 6.5,
  capitalGainsTaxPct: 19,
};

export const AmortizeVsInvestPage: React.FC = () => {
  const { showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<AmortizeVsInvestInput>(() => {
    const sp = readShareParams('amortizar-invertir');
    if (!sp) return DEFAULTS;
    return {
      lumpSum: getParamNumber(sp, 'ls', DEFAULTS.lumpSum, 0, 5000000),
      remainingMortgage: getParamNumber(sp, 'rem', DEFAULTS.remainingMortgage, 0, 5000000),
      remainingYears: getParamNumber(sp, 'yrs', DEFAULTS.remainingYears, 1, 50),
      mortgageTinPct: getParamNumber(sp, 'tin', DEFAULTS.mortgageTinPct, 0, 20),
      earlyRepaymentFeePct: getParamNumber(sp, 'fee', DEFAULTS.earlyRepaymentFeePct, 0, 10),
      expectedGrossReturnPct: getParamNumber(sp, 'ret', DEFAULTS.expectedGrossReturnPct, 0, 25),
      capitalGainsTaxPct: getParamNumber(sp, 'tax', DEFAULTS.capitalGainsTaxPct, 0, 35),
    };
  });
  const [snapshot, setSnapshot] = useState<AmortizeVsInvestInput | null>(null);

  const update = <K extends keyof AmortizeVsInvestInput>(key: K, val: AmortizeVsInvestInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: AmortizeVsInvestInput) => AmortizeVsInvestInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculateAmortizeVsInvest(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'amortizar-invertir',
      {
        ls: input.lumpSum,
        rem: input.remainingMortgage,
        yrs: input.remainingYears,
        tin: input.mortgageTinPct,
        fee: input.earlyRepaymentFeePct,
        ret: input.expectedGrossReturnPct,
        tax: input.capitalGainsTaxPct,
      },
      showToast
    );

  const chartData = [
    { name: 'Amort. Cuota', beneficio: Math.max(0, Math.round(result.amortizeReduceQuota.netBenefit)), color: '#64748b' },
    { name: 'Amort. Plazo', beneficio: Math.max(0, Math.round(result.amortizeReduceTerm.netBenefit)), color: '#0f766e' },
    { name: 'Invertir (neto)', beneficio: Math.max(0, Math.round(result.investOption.netGain)), color: '#6366f1' },
  ];

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Estrategia Financiera"
        title="¿Amortizar Hipoteca o Invertir?"
        description="Si tienes un ahorro extra, compara el ahorro garantizado de quitarte deuda (reduciendo plazo o cuota) frente a invertirlo descontando impuestos del ahorro en España."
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
            id: 'highMortgage',
            label: '¿Y si mi hipoteca está al 4,5%?',
            apply: () => applyWhatIf((p) => ({ ...p, mortgageTinPct: 4.5 })),
          },
          {
            id: 'conservative',
            label: '¿Y si invierto conservador al 3%?',
            apply: () => applyWhatIf((p) => ({ ...p, expectedGrossReturnPct: 3.0 })),
          },
          {
            id: 'doubleLump',
            label: '¿Y si aporto 30.000 €?',
            apply: () => applyWhatIf((p) => ({ ...p, lumpSum: 30000 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
          <SmartSlider label="Dinero extra disponible hoy" value={input.lumpSum} onChange={(v) => update('lumpSum', v)} min={2000} max={100000} step={1000} unit="€" presets={[{ label: '10k €', value: 10000 }, { label: '15k €', value: 15000 }, { label: '30k €', value: 30000 }]} />
          <SmartSlider label="Capital pendiente de tu hipoteca" value={input.remainingMortgage} onChange={(v) => update('remainingMortgage', v)} min={20000} max={450000} step={5000} unit="€" />
          <SmartSlider label="Años restantes de hipoteca" value={input.remainingYears} onChange={(v) => update('remainingYears', v)} min={3} max={35} step={1} unit="años" />
          <SmartSlider label="Interés actual de tu hipoteca (TIN)" value={input.mortgageTinPct} onChange={(v) => update('mortgageTinPct', v)} min={0.5} max={7.0} step={0.1} unit="%" glossaryId="amortizacion-anticipada" />
          <SmartSlider label="Comisión de amortización anticipada" value={input.earlyRepaymentFeePct} onChange={(v) => update('earlyRepaymentFeePct', v)} min={0} max={2.0} step={0.25} unit="%" />
          <SmartSlider label="Rentabilidad anual esperada invirtiendo" value={input.expectedGrossReturnPct} onChange={(v) => update('expectedGrossReturnPct', v)} min={1.0} max={12.0} step={0.5} unit="%" glossaryId="coste-oportunidad" />
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-800 dark:text-slate-100">
              Fiscalidad del ahorro aplicada (tramos España 2025–2026)
            </p>
            <p>
              Tramos progresivos vigentes (Ley 7/2024): <strong>19%</strong> hasta 6.000 €, <strong>21%</strong> hasta 50.000 €, <strong>23%</strong> hasta 200.000 €, <strong>27%</strong> hasta 300.000 € y <strong>30%</strong> en adelante. Ambas opciones se comparan de forma simétrica al mismo horizonte reinvirtiendo el flujo liberado.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-orange-50/70 via-white to-white dark:from-orange-950/30 dark:via-slate-900 dark:to-slate-900 border border-orange-200 dark:border-orange-900 p-6 shadow-md space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white grid place-items-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  Veredicto matemático a {input.remainingYears} años
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {result.winner === 'invest'
                    ? `Invertir genera ${formatEur(result.advantageEur)} netos más`
                    : result.winner === 'amortize'
                      ? `Amortizar plazo ahorra ${formatEur(result.advantageEur)} más (y sin riesgo)`
                      : 'Prácticamente empate entre ambas opciones'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <p className="text-[11px] font-bold text-slate-500">1. Amortizar Cuota</p>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white">
                  +{formatEur(result.amortizeReduceQuota.netBenefit)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Baja tu cuota en {formatEur(result.amortizeReduceQuota.monthlySavings)}/mes
                </p>
              </div>

              <div className={`rounded-2xl p-4 border space-y-1 ${result.winner === 'amortize' ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800' : 'bg-white dark:bg-slate-950/70 border-slate-200 dark:border-slate-800'}`}>
                <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400">2. Amortizar Plazo</p>
                <p className="text-xl font-extrabold font-mono text-teal-900 dark:text-teal-200">
                  +{formatEur(result.amortizeReduceTerm.netBenefit)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Te quitas <strong>{result.amortizeReduceTerm.monthsSaved} meses</strong> ({formatPct(input.mortgageTinPct, 1)} seguro)
                </p>
              </div>

              <div className={`rounded-2xl p-4 border space-y-1 ${result.winner === 'invest' ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800' : 'bg-white dark:bg-slate-950/70 border-slate-200 dark:border-slate-800'}`}>
                <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400">3. Invertir (neto)</p>
                <p className="text-xl font-extrabold font-mono text-indigo-900 dark:text-indigo-200">
                  +{formatEur(result.investOption.netGain)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Descontando {formatEur(result.investOption.taxesOnGain)} de impuestos
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>Clave de riesgo:</strong> Amortizar hipoteca equivale a una rentabilidad{' '}
                <strong>100% garantizada y libre de impuestos del {formatPct(input.mortgageTinPct)}</strong>. Invertir puede rendir más ({formatPct(result.investOption.effectiveNetReturnPct)} neto estimado), pero conlleva volatilidad de mercado.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Beneficio neto comparado de cada decisión
              </h3>
              <ConceptBadge glossaryId="amortizacion-anticipada" compact />
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 15, left: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
                  <XAxis dataKey="name" tick={chartTheme.axisTick} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k €`} tick={chartTheme.axisTick} />
                  <Tooltip
                    cursor={chartTheme.barCursor}
                    contentStyle={chartTheme.tooltipContentStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(val: number) => formatEur(val)}
                  />
                  <Bar dataKey="beneficio" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
