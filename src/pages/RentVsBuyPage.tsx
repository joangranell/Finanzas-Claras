import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { calculateRentVsBuy, RentVsBuyInput } from '../engines/rentVsBuy';
import { useApp } from '../store/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { formatEur, getParamNumber, readShareParams, shareSimulation } from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';

const DEFAULTS: RentVsBuyInput = {
  propertyPrice: 250000,
  initialSavings: 75000,
  buyingTaxesAndCostsPct: 10,
  mortgageTinPct: 3.0,
  mortgageYears: 25,
  annualMaintenanceAndIbiPct: 1.2,
  annualHomeAppreciationPct: 2.5,
  monthlyRent: 1050,
  annualRentIncreasePct: 2.5,
  investmentReturnPct: 6.0,
  horizonYears: 15,
};

export const RentVsBuyPage: React.FC = () => {
  const { showToast } = useApp();
  const chartTheme = useChartTheme();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [input, setInput] = useState<RentVsBuyInput>(() => {
    const sp = readShareParams('alquilar-comprar');
    if (!sp) return DEFAULTS;
    return {
      propertyPrice: getParamNumber(sp, 'p', DEFAULTS.propertyPrice, 0, 5000000),
      initialSavings: getParamNumber(sp, 's', DEFAULTS.initialSavings, 0, 5000000),
      buyingTaxesAndCostsPct: getParamNumber(sp, 'tax', DEFAULTS.buyingTaxesAndCostsPct, 0, 20),
      mortgageTinPct: getParamNumber(sp, 'tin', DEFAULTS.mortgageTinPct, 0, 20),
      mortgageYears: getParamNumber(sp, 'my', DEFAULTS.mortgageYears, 5, 40),
      annualMaintenanceAndIbiPct: getParamNumber(sp, 'mnt', DEFAULTS.annualMaintenanceAndIbiPct, 0, 5),
      annualHomeAppreciationPct: getParamNumber(sp, 'app', DEFAULTS.annualHomeAppreciationPct, -5, 15),
      monthlyRent: getParamNumber(sp, 'r', DEFAULTS.monthlyRent, 0, 20000),
      annualRentIncreasePct: getParamNumber(sp, 'ri', DEFAULTS.annualRentIncreasePct, 0, 15),
      investmentReturnPct: getParamNumber(sp, 'inv', DEFAULTS.investmentReturnPct, 0, 25),
      horizonYears: getParamNumber(sp, 'h', DEFAULTS.horizonYears, 1, 40),
    };
  });
  const [snapshot, setSnapshot] = useState<RentVsBuyInput | null>(null);

  const update = <K extends keyof RentVsBuyInput>(key: K, val: RentVsBuyInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: RentVsBuyInput) => RentVsBuyInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculateRentVsBuy(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'alquilar-comprar',
      {
        p: input.propertyPrice,
        s: input.initialSavings,
        tax: input.buyingTaxesAndCostsPct,
        tin: input.mortgageTinPct,
        my: input.mortgageYears,
        mnt: input.annualMaintenanceAndIbiPct,
        app: input.annualHomeAppreciationPct,
        r: input.monthlyRent,
        ri: input.annualRentIncreasePct,
        inv: input.investmentReturnPct,
        h: input.horizonYears,
      },
      showToast
    );

  const chartData = result.yearlyComparison.map((r) => ({
    year: `Año ${r.year}`,
    'Patrimonio Comprando': Math.round(r.buyNetWorth),
    'Patrimonio Alquilando + Invirtiendo': Math.round(r.rentNetWorth),
  }));

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Vivienda · Coste de Oportunidad"
        title="¿Alquilar o Comprar vivienda?"
        description="Compara tu patrimonio neto al comprar (descontando hipoteca, impuestos y mantenimiento) frente a alquilar e invertir el capital inicial."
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
            id: 'shortStay',
            label: '¿Y si solo me quedo 5 años?',
            apply: () => applyWhatIf((p) => ({ ...p, horizonYears: 5 })),
          },
          {
            id: 'longStay',
            label: '¿Y si vivo 25 años ahí?',
            apply: () => applyWhatIf((p) => ({ ...p, horizonYears: 25 })),
          },
          {
            id: 'noInvest',
            label: '¿Y si alquilando NO invierto (0%)?',
            apply: () => applyWhatIf((p) => ({ ...p, investmentReturnPct: 0 })),
          },
          {
            id: 'highRent',
            label: '¿Y si el alquiler sube a 1.400 €/mes?',
            apply: () => applyWhatIf((p) => ({ ...p, monthlyRent: 1400 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-teal-700 dark:text-teal-400">Escenario Compra</h2>
            <SmartSlider label="Precio de la vivienda" value={input.propertyPrice} onChange={(v) => update('propertyPrice', v)} min={80000} max={700000} step={5000} unit="€" />
            <SmartSlider label="Ahorro inicial disponible" value={input.initialSavings} onChange={(v) => update('initialSavings', v)} min={20000} max={250000} step={5000} unit="€" />
            <SmartSlider label="TIN hipoteca" value={input.mortgageTinPct} onChange={(v) => update('mortgageTinPct', v)} min={1.5} max={6.5} step={0.1} unit="%" glossaryId="tin" />
            <SmartSlider label="Impuestos y gastos de compra" value={input.buyingTaxesAndCostsPct} onChange={(v) => update('buyingTaxesAndCostsPct', v)} min={6} max={13} step={0.5} unit="%" glossaryId="gastos-compra" />
            <SmartSlider label="Revalorización anual vivienda" value={input.annualHomeAppreciationPct} onChange={(v) => update('annualHomeAppreciationPct', v)} min={0} max={6} step={0.25} unit="%" />

            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((s) => !s)}
              className="no-print w-full flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300"
            >
              <span>Parámetros avanzados (plazo {input.mortgageYears}a · IBI/mant. {input.annualMaintenanceAndIbiPct}%)</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="space-y-4 pt-2">
                <SmartSlider label="Plazo de la hipoteca" value={input.mortgageYears} onChange={(v) => update('mortgageYears', v)} min={10} max={35} step={1} unit="años" />
                <SmartSlider label="IBI, comunidad y mantenimiento anual" value={input.annualMaintenanceAndIbiPct} onChange={(v) => update('annualMaintenanceAndIbiPct', v)} min={0} max={3} step={0.1} unit="%" />
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-400">Escenario Alquiler + Inversión</h2>
            <SmartSlider label="Alquiler mensual equivalente" value={input.monthlyRent} onChange={(v) => update('monthlyRent', v)} min={400} max={3000} step={50} unit="€/mes" />
            <SmartSlider label="Subida anual del alquiler" value={input.annualRentIncreasePct} onChange={(v) => update('annualRentIncreasePct', v)} min={0} max={6} step={0.25} unit="%" />
            <SmartSlider label="Rentabilidad anual si inviertes tu ahorro" value={input.investmentReturnPct} onChange={(v) => update('investmentReturnPct', v)} min={0} max={10} step={0.5} unit="%" glossaryId="coste-oportunidad" />
            <SmartSlider label="Años que planeas quedarte (horizonte)" value={input.horizonYears} onChange={(v) => update('horizonYears', v)} min={3} max={30} step={1} unit="años" presets={[{ label: '5a', value: 5 }, { label: '10a', value: 10 }, { label: '15a', value: 15 }, { label: '25a', value: 25 }]} />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5 lg:sticky lg:top-20">
          <div className="rounded-3xl bg-gradient-to-br from-sky-50 via-white to-white dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-900 border border-sky-200 dark:border-sky-800 p-6 shadow-md space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white grid place-items-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  Resultado a {input.horizonYears} años
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {result.winner === 'buy'
                    ? `Comprar sale mejor por ${formatEur(result.netWorthAdvantage)}`
                    : result.winner === 'rent'
                      ? `Alquilar e invertir sale mejor por ${formatEur(result.netWorthAdvantage)}`
                      : 'Prácticamente empate financiero'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cuota hipoteca estimada: <strong className="font-mono">{formatEur(result.monthlyMortgagePayment)}/mes</strong> vs Alquiler inicial:{' '}
                  <strong className="font-mono">{formatEur(input.monthlyRent)}/mes</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`rounded-2xl p-4 border ${result.winner === 'buy' ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800' : 'bg-white dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'}`}>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Patrimonio neto comprando</p>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatEur(result.buyNetWorthAtHorizon)}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Valor vivienda (−3% venta) menos hipoteca + ahorro invertido</p>
              </div>

              <div className={`rounded-2xl p-4 border ${result.winner === 'rent' ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800' : 'bg-white dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'}`}>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Patrimonio alquilando + invirtiendo</p>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatEur(result.rentNetWorthAtHorizon)}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Cartera neta tras aplicar IRPF del ahorro España (19%–30%)</p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>
                {result.breakEvenYear
                  ? `A partir del año ${result.breakEvenYear}, los impuestos iniciales de compra (~${input.buyingTaxesAndCostsPct}%) ya se han compensado y comprar supera en patrimonio a alquilar.`
                  : `En este horizonte de ${input.horizonYears} años, los gastos iniciales de compra y el coste de oportunidad de invertir la entrada al ${input.investmentReturnPct}% hacen que alquilar genere más patrimonio.`}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Evolución del patrimonio neto año a año
              </h3>
              <ConceptBadge glossaryId="coste-oportunidad" compact />
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
                  <XAxis dataKey="year" tick={chartTheme.axisTick} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k €`} tick={chartTheme.axisTick} />
                  <Tooltip
                    contentStyle={chartTheme.tooltipContentStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(val: number) => formatEur(val)}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="Patrimonio Comprando" stroke="#0f766e" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="Patrimonio Alquilando + Invirtiendo" stroke="#6366f1" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
