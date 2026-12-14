import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Award, Printer, Scale, Sparkles, Trash2 } from 'lucide-react';
import { ComparisonCategory, RouteId, SavedScenario, useApp } from '../store/AppContext';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { calculateMortgage, MortgageInput } from '../engines/mortgage';
import { useChartTheme } from '../hooks/useChartTheme';
import { trackEvent } from '../utils/analytics';
import { formatEur, formatPct } from '../utils/format';

const CATEGORY_META: Record<
  ComparisonCategory,
  { label: string; route: RouteId; tip: string }
> = {
  hipoteca: {
    label: 'Hipotecas',
    route: 'hipoteca',
    tip: 'Para comparar ofertas de bancos de forma justa, fíjate especialmente en la TAE estimada (incluye comisiones y seguros), los intereses totales y la cuota bajo estrés si el tipo es variable o mixto.',
  },
  prestamo: {
    label: 'Préstamos Personales',
    route: 'prestamo',
    tip: 'Dos préstamos con el mismo TIN pueden tener costes muy distintos. Compara siempre la TAE real y el sobrecoste total en euros.',
  },
  finiquito: {
    label: 'Finiquitos',
    route: 'finiquito',
    tip: 'Compara distintos escenarios de salida (baja voluntaria, despido objetivo o improcedente) viendo por separado el finiquito tributable y la indemnización exenta.',
  },
  compuesto: {
    label: 'Interés Compuesto',
    route: 'compuesto',
    tip: 'Compara distintas aportaciones, plazos o rentabilidades observando tanto el saldo nominal como el poder adquisitivo real ajustado por inflación.',
  },
  nomina: {
    label: 'Nóminas (Bruto → Neto)',
    route: 'nomina',
    tip: 'Compara dos ofertas salariales mirando el salario neto anual y el tipo efectivo de IRPF (no solo el tramo marginal).',
  },
};

function findBestIndices(items: SavedScenario[], metricKey: string, better: 'lower' | 'higher' | 'neutral'): Set<number> {
  const winners = new Set<number>();
  if (better === 'neutral' || items.length < 2) return winners;
  const vals = items.map((it) => it.metrics.find((m) => m.key === metricKey)?.value);
  const valid = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length < 2) return winners;
  const target = better === 'lower' ? Math.min(...valid) : Math.max(...valid);
  vals.forEach((v, idx) => {
    if (v !== undefined && Math.abs(v - target) < 0.01) winners.add(idx);
  });
  return winners;
}

export const ComparePage: React.FC = () => {
  const {
    scenarios,
    addScenariosBatch,
    removeScenario,
    clearScenariosByCategory,
    navigate,
  } = useApp();
  const chartTheme = useChartTheme();
  const [confirmClear, setConfirmClear] = useState(false);

  const loadBankExample = () => {
    const base: Omit<MortgageInput, 'type' | 'fixedTinPct' | 'years' | 'annualLinkedCosts'> = {
      propertyPrice: 240000,
      savings: 75000,
      euriborPct: 2.5,
      spreadPct: 0.65,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 0,
      monthlyNetIncome: 3200,
    };

    const offers: { name: string; input: MortgageInput }[] = [
      {
        name: 'Banco A · Fija 2,75% (25a)',
        input: { ...base, type: 'fixed', fixedTinPct: 2.75, years: 25, annualLinkedCosts: 300 },
      },
      {
        name: 'Banco B · Mixta 2,10% (5a) + E+0,65%',
        input: { ...base, type: 'mixed', fixedTinPct: 2.1, years: 25, annualLinkedCosts: 650 },
      },
      {
        name: 'Banco C · Fija 2,95% (30a)',
        input: { ...base, type: 'fixed', fixedTinPct: 2.95, years: 30, annualLinkedCosts: 450 },
      },
    ];

    const built = offers.map(({ name, input }) => {
      const res = calculateMortgage(input);
      const stress2 = res.stressScenarios.find((s) => s.euriborDelta === 2);
      const typeLabel =
        input.type === 'fixed' ? 'Fija' : `Mixta (${res.effectiveMixedFixedYears}a fija)`;

      return {
        category: 'hipoteca' as const,
        name,
        subtitle: `${formatEur(res.loanAmount)} a ${input.years} años · ${typeLabel}`,
        metrics: [
          {
            key: 'monthly',
            label: 'Cuota mensual inicial',
            value: res.initialMonthlyPayment,
            formatted: `${formatEur(res.initialMonthlyPayment)}/mes`,
            better: 'lower' as const,
          },
          {
            key: 'tin',
            label: 'TIN inicial',
            value: res.initialTinPct,
            formatted: formatPct(res.initialTinPct),
            better: 'lower' as const,
            glossaryId: 'tin',
          },
          {
            key: 'tae',
            label: 'TAE estimada (para comparar)',
            value: res.estimatedTaePct,
            formatted: formatPct(res.estimatedTaePct),
            better: 'lower' as const,
            glossaryId: 'tae',
          },
          {
            key: 'stress',
            label: 'Cuota si Euríbor +2%',
            value:
              input.type === 'fixed'
                ? res.initialMonthlyPayment
                : (stress2?.newMonthlyPayment ?? res.initialMonthlyPayment),
            formatted:
              input.type === 'fixed'
                ? `${formatEur(res.initialMonthlyPayment)} (sin cambio)`
                : `${formatEur(stress2?.newMonthlyPayment ?? res.initialMonthlyPayment)}/mes`,
            better: 'lower' as const,
            glossaryId: 'euribor',
          },
          {
            key: 'interest',
            label: 'Intereses totales',
            value: res.totalInterest,
            formatted: formatEur(res.totalInterest),
            better: 'lower' as const,
          },
          {
            key: 'totalCost',
            label: 'Total pagado al banco (incl. gastos/seguros)',
            value: res.totalPaidToBank,
            formatted: formatEur(res.totalPaidToBank),
            better: 'lower' as const,
          },
        ],
        chartValues: {
          primaryLabel: 'Capital prestado',
          primaryValue: res.loanAmount,
          secondaryLabel: 'Intereses y gastos',
          secondaryValue: res.totalInterest + res.openingFeeAmount + res.totalLinkedCosts,
        },
        highlightNote:
          input.type === 'fixed'
            ? `Cuota estable de ${formatEur(res.initialMonthlyPayment)}/mes durante ${input.years} años.`
            : `Cuota inicial baja, pero expuesta al Euríbor a partir del año ${res.effectiveMixedFixedYears + 1} y con seguros más caros.`,
      };
    });

    addScenariosBatch(built, 'Ejemplo de 3 bancos cargado para comparar', 'load_compare_example');
    setActiveCategory('hipoteca');
  };

  const availableCategories = useMemo(() => {
    const set = new Set<ComparisonCategory>();
    scenarios.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [scenarios]);

  const [activeCategory, setActiveCategory] = useState<ComparisonCategory>(
    availableCategories[0] ?? 'hipoteca'
  );

  const effectiveCategory = availableCategories.includes(activeCategory)
    ? activeCategory
    : availableCategories[0] ?? 'hipoteca';

  const currentItems = useMemo(
    () => scenarios.filter((s) => s.category === effectiveCategory),
    [scenarios, effectiveCategory]
  );

  const metricDefs = useMemo(() => {
    if (currentItems.length === 0) return [];
    return currentItems[0].metrics.map((m) => ({
      key: m.key,
      label: m.label,
      better: m.better,
      glossaryId: m.glossaryId,
    }));
  }, [currentItems]);

  // Veredicto automático sencillo
  const verdict = useMemo(() => {
    if (currentItems.length < 2) return null;
    if (effectiveCategory === 'hipoteca' || effectiveCategory === 'prestamo') {
      const sortedByTotal = [...currentItems].sort((a, b) => {
        const va = a.metrics.find((m) => m.key === 'totalCost')?.value ?? Infinity;
        const vb = b.metrics.find((m) => m.key === 'totalCost')?.value ?? Infinity;
        return va - vb;
      });
      const cheapest = sortedByTotal[0];
      const mostExpensive = sortedByTotal[sortedByTotal.length - 1];
      const cVal = cheapest.metrics.find((m) => m.key === 'totalCost')?.value ?? 0;
      const eVal = mostExpensive.metrics.find((m) => m.key === 'totalCost')?.value ?? 0;
      const diff = Math.max(0, eVal - cVal);

      const sortedByQuota = [...currentItems].sort((a, b) => {
        const va = a.metrics.find((m) => m.key === 'monthly')?.value ?? Infinity;
        const vb = b.metrics.find((m) => m.key === 'monthly')?.value ?? Infinity;
        return va - vb;
      });
      const lowestQuota = sortedByQuota[0];

      return `La opción más económica en coste total es "${cheapest.name}", ahorrando ${formatEur(diff)} frente a "${mostExpensive.name}". ${
        lowestQuota.id !== cheapest.id
          ? `Si priorizas liquidez mes a mes, "${lowestQuota.name}" tiene la cuota inicial más baja.`
          : 'Además, también ofrece la cuota mensual inicial más baja.'
      }`;
    }

    if (effectiveCategory === 'finiquito' || effectiveCategory === 'nomina' || effectiveCategory === 'compuesto') {
      const key =
        effectiveCategory === 'finiquito'
          ? 'totalNet'
          : effectiveCategory === 'nomina'
            ? 'netAnnual'
            : 'finalNominal';
      const sorted = [...currentItems].sort((a, b) => {
        const va = a.metrics.find((m) => m.key === key)?.value ?? 0;
        const vb = b.metrics.find((m) => m.key === key)?.value ?? 0;
        return vb - va;
      });
      const best = sorted[0];
      const worst = sorted[sorted.length - 1];
      const diff =
        (best.metrics.find((m) => m.key === key)?.value ?? 0) -
        (worst.metrics.find((m) => m.key === key)?.value ?? 0);
      return `"${best.name}" obtiene el resultado económico más alto, con una ventaja de ${formatEur(diff)} frente a "${worst.name}".`;
    }
    return null;
  }, [currentItems, effectiveCategory]);

  const chartData = currentItems.map((s) => ({
    name: s.name.length > 14 ? s.name.slice(0, 13) + '…' : s.name,
    fullName: s.name,
    [s.chartValues.primaryLabel]: Math.round(s.chartValues.primaryValue),
    [s.chartValues.secondaryLabel]: Math.round(s.chartValues.secondaryValue),
  }));

  if (scenarios.length === 0) {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 grid place-items-center">
          <Scale className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Tu Comparador Multi-Escenario está vacío
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Entra en cualquier simulador (por ejemplo <strong>Hipotecas</strong> o <strong>Préstamo Personal</strong>),
          configura la oferta de un banco y pulsa <strong>"+ Añadir para comparar"</strong>. Repite con una segunda oferta
          para enfrentarlas lado a lado aquí.
        </p>
        <div className="flex justify-center gap-3 pt-2 flex-wrap">
          <button
            type="button"
            onClick={loadBankExample}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            Ver ejemplo: Banco A vs Banco B vs Banco C
          </button>
          <button
            type="button"
            onClick={() => navigate('hipoteca')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold"
          >
            Simular Hipotecas <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => navigate('prestamo')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-bold"
          >
            Simular Préstamo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 rounded-full mb-2">
            Comparador Multi-Escenario
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Compara tus escenarios lado a lado
          </h1>
        </div>

        <div className="no-print flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate(CATEGORY_META[effectiveCategory].route)}
            className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            + Añadir otra opción de {CATEGORY_META[effectiveCategory].label}
          </button>
          <button
            type="button"
            onClick={() => {
              trackEvent('export_pdf', { simulator: 'comparar' });
              window.print();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar PDF
          </button>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold hover:bg-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Vaciar grupo
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-800 text-xs">
              <span className="font-bold text-rose-900 dark:text-rose-200">¿Seguro?</span>
              <button
                type="button"
                onClick={() => {
                  clearScenariosByCategory(effectiveCategory);
                  setConfirmClear(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-rose-700 text-white font-bold"
              >
                Sí, vaciar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Category tabs */}
      <div role="tablist" aria-label="Categorías comparadas" className="no-print flex flex-wrap gap-2">
        {availableCategories.map((cat) => {
          const count = scenarios.filter((s) => s.category === cat).length;
          const active = effectiveCategory === cat;
          return (
            <button
              key={cat}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setConfirmClear(false);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors border ${
                active
                  ? 'bg-slate-900 dark:bg-teal-700 text-white border-transparent'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-600'
              }`}
            >
              {CATEGORY_META[cat].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Educational tip */}
      <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-indigo-950 dark:text-indigo-100 leading-relaxed">
          <strong>Guía para comparar:</strong> {CATEGORY_META[effectiveCategory].tip}
        </p>
        {(effectiveCategory === 'hipoteca' || effectiveCategory === 'prestamo') && (
          <div className="shrink-0">
            <ConceptBadge glossaryId="tae" label="¿Por qué comparar con la TAE?" />
          </div>
        )}
      </div>

      {/* Verdict banner */}
      {verdict && (
        <div className="rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-700 text-white p-5 flex items-start gap-3 shadow-md">
          <Award className="w-6 h-6 text-teal-200 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-teal-200">
              Veredicto automático
            </p>
            <p className="text-sm sm:text-base font-semibold mt-0.5">{verdict}</p>
          </div>
        </div>
      )}

      {currentItems.length === 1 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          Tienes <strong>1 escenario</strong> guardado en {CATEGORY_META[effectiveCategory].label}. Vuelve al simulador, cambia las condiciones (por ejemplo las de otro banco) y añade al menos una segunda opción para ver el ganador en cada fila.
        </div>
      )}

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs print-expand">
        <table className="w-full text-left border-collapse text-sm print:text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <th scope="col" className="p-3 sm:p-4 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400 min-w-[160px] print:min-w-0">
                Concepto / Métrica
              </th>
              {currentItems.map((item) => (
                <th key={item.id} scope="col" className="p-3 sm:p-4 min-w-[170px] print:min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white text-sm">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeScenario(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                      title="Eliminar escenario"
                      className="no-print p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {metricDefs.map((def) => {
              const bestSet = findBestIndices(currentItems, def.key, def.better);
              return (
                <tr key={def.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <th scope="row" className="p-3 sm:p-4 font-semibold text-slate-700 dark:text-slate-200">
                    <div className="flex flex-col gap-1 items-start">
                      <span>{def.label}</span>
                      {def.glossaryId && <ConceptBadge glossaryId={def.glossaryId} compact />}
                    </div>
                  </th>
                  {currentItems.map((item, idx) => {
                    const metric = item.metrics.find((m) => m.key === def.key);
                    const isBest = bestSet.has(idx);
                    return (
                      <td key={item.id} className="p-3 sm:p-4 font-mono tabular-nums">
                        {isBest ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300 font-extrabold text-xs sm:text-sm">
                            {metric?.formatted ?? '—'} <span aria-hidden="true">✓</span>
                            <span className="sr-only">(mejor opción)</span>
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {metric?.formatted ?? '—'}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            <tr>
              <th scope="row" className="p-3 sm:p-4 font-semibold text-slate-700 dark:text-slate-200">
                Lectura rápida
              </th>
              {currentItems.map((item) => (
                <td key={item.id} className="p-3 sm:p-4 text-xs text-slate-600 dark:text-slate-400">
                  {item.highlightNote}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Visual Chart Comparison (leyenda HTML propia para evitar solapamientos en móvil 390px) */}
      {currentItems.length >= 2 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 overflow-hidden print-break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Comparativa visual
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-teal-700 shrink-0" />
                {currentItems[0].chartValues.primaryLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-amber-500 shrink-0" />
                {currentItems[0].chartValues.secondaryLabel}
              </span>
            </div>
          </div>

          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
                <XAxis
                  dataKey="name"
                  tick={chartTheme.axisTick}
                  interval={0}
                  tickMargin={8}
                />
                <YAxis
                  width={56}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k €`}
                  tick={chartTheme.axisTick}
                />
                <Tooltip
                  cursor={chartTheme.barCursor}
                  contentStyle={chartTheme.tooltipContentStyle}
                  labelStyle={chartTheme.tooltipLabelStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => formatEur(value)}
                />
                <Bar
                  dataKey={currentItems[0].chartValues.primaryLabel}
                  fill="#0f766e"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
                <Bar
                  dataKey={currentItems[0].chartValues.secondaryLabel}
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
