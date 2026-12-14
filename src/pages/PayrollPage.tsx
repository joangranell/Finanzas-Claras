import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Lightbulb, Scale } from 'lucide-react';
import { calculatePayroll, ContractType, PayrollInput } from '../engines/payroll';
import { useApp } from '../store/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  formatEur,
  formatPct,
  getParamBoolean,
  getParamNumber,
  getParamString,
  readShareParams,
  shareSimulation,
} from '../utils/format';
import { SimulatorHeader } from '../components/ui/SimulatorHeader';
import { SmartSlider } from '../components/ui/SmartSlider';
import { ConceptBadge } from '../components/ui/ConceptBadge';
import { WhatIfBar } from '../components/ui/WhatIfBar';
import { AddToCompareModal } from '../components/ui/AddToCompareModal';

const DEFAULTS: PayrollInput = {
  grossAnnualSalary: 32000,
  numPays: 14,
  contractType: 'indefinido',
  childrenUnder25: 0,
  ageOver65: false,
};

export const PayrollPage: React.FC = () => {
  const { addScenario, showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<PayrollInput>(() => {
    const sp = readShareParams('nomina');
    if (!sp) return DEFAULTS;
    const np = getParamNumber(sp, 'np', DEFAULTS.numPays);
    const ct = getParamString(sp, 'ct', DEFAULTS.contractType) as ContractType;
    return {
      grossAnnualSalary: getParamNumber(sp, 'sal', DEFAULTS.grossAnnualSalary, 0, 1000000),
      numPays: np === 12 ? 12 : 14,
      contractType: ct === 'temporal' ? 'temporal' : 'indefinido',
      childrenUnder25: getParamNumber(sp, 'ch', DEFAULTS.childrenUnder25, 0, 12),
      ageOver65: getParamBoolean(sp, 'o65', DEFAULTS.ageOver65),
    };
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<PayrollInput | null>(null);

  const update = <K extends keyof PayrollInput>(key: K, val: PayrollInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyWhatIf = (fn: (prev: PayrollInput) => PayrollInput) => {
    if (!snapshot) setSnapshot(input);
    setInput((prev) => fn(prev));
  };

  const result = useMemo(() => calculatePayroll(input), [input]);

  const handleShare = () =>
    shareSimulation(
      'nomina',
      {
        sal: input.grossAnnualSalary,
        np: input.numPays,
        ct: input.contractType,
        ch: input.childrenUnder25,
        o65: input.ageOver65,
      },
      showToast
    );

  const bracketChart = result.brackets
    .filter((b) => b.taxableInBracket > 0)
    .map((b) => ({
      tramo: `${b.ratePct}%`,
      rango: b.label,
      'Base en tramo': Math.round(b.taxableInBracket),
      'Impuesto en tramo': Math.round(b.taxPaid),
    }));

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Laboral España · IRPF Progresivo"
        title="Calculadora de Nómina (Bruto → Neto)"
        description="Entiende exactamente cuánto pagas de Seguridad Social e IRPF escalón por escalón y comprueba por qué una subida salarial siempre mejora tu neto."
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
            id: 'raise3k',
            label: '¿Y si me suben +3.000 €/año?',
            apply: () => applyWhatIf((p) => ({ ...p, grossAnnualSalary: p.grossAnnualSalary + 3000 })),
          },
          {
            id: 'jumpBracket',
            label: 'Probar "salto de tramo" (36.000 €)',
            apply: () => applyWhatIf((p) => ({ ...p, grossAnnualSalary: 36000 })),
          },
          {
            id: 'pays12',
            label: '¿Y si prorrateo a 12 pagas?',
            apply: () => applyWhatIf((p) => ({ ...p, numPays: 12 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
          <SmartSlider
            label="Salario bruto anual"
            value={input.grossAnnualSalary}
            onChange={(v) => update('grossAnnualSalary', v)}
            min={15876}
            max={120000}
            step={500}
            unit="€/año"
            presets={[
              { label: '20.000 €', value: 20000 },
              { label: '32.000 €', value: 32000 },
              { label: '45.000 €', value: 45000 },
              { label: '65.000 €', value: 65000 },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Número de pagas
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {([12, 14] as const).map((np) => (
                  <button
                    key={np}
                    type="button"
                    aria-pressed={input.numPays === np}
                    onClick={() => update('numPays', np)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      input.numPays === np
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {np} pagas
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Tipo de contrato
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['indefinido', 'temporal'] as const).map((ct) => (
                  <button
                    key={ct}
                    type="button"
                    aria-pressed={input.contractType === ct}
                    onClick={() => update('contractType', ct)}
                    className={`py-2 rounded-xl text-xs font-bold border capitalize ${
                      input.contractType === ct
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {ct}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <SmartSlider
            label="Hijos menores de 25 años a cargo"
            value={input.childrenUnder25}
            onChange={(v) => update('childrenUnder25', v)}
            min={0}
            max={5}
            step={1}
            unit="hijos"
            hint="Aumenta el mínimo familiar exento de IRPF"
          />

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Contribuyente mayor de 65 años
              </span>
              <span className="block text-[11px] text-slate-500">
                Incrementa el mínimo personal exento (+1.150 €)
              </span>
            </div>
            <input
              type="checkbox"
              checked={input.ageOver65}
              onChange={(e) => update('ageOver65', e.target.checked)}
              className="w-4 h-4 accent-teal-600 rounded"
            />
          </label>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-violet-50 via-white to-white dark:from-violet-950/40 dark:via-slate-900 dark:to-slate-900 border border-violet-200 dark:border-violet-800 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                  Salario neto mensual ({input.numPays} pagas)
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
                  {formatEur(result.netMonthly)}
                  <span className="text-base font-sans font-semibold text-slate-500">/paga</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Neto anual: <strong className="font-mono text-slate-800 dark:text-slate-200">{formatEur(result.netAnnual)}</strong> (de {formatEur(result.grossAnnual)} brutos)
                </p>
              </div>
              <ConceptBadge glossaryId="irpf-tramos" label="¿Marginal vs Efectivo?" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">IRPF efectivo real</p>
                <p className="text-xl font-extrabold font-mono text-violet-700 dark:text-violet-300">
                  {formatPct(result.irpfEffectivePct)}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{formatEur(result.irpfAnnual)}/año</p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Tramo marginal (último €)</p>
                <p className="text-xl font-extrabold font-mono text-amber-700 dark:text-amber-400">
                  {result.irpfMarginalPct} %
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Solo para el último escalón</p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Seguridad Social (2026)</p>
                <p className="text-xl font-extrabold font-mono text-slate-800 dark:text-slate-100">
                  {formatPct(result.workerSocialSecurityPct)}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {formatEur(result.workerSocialSecurityAnnual)}/año
                  {result.solidarityContributionAnnual > 0 && ` (incl. ${formatEur(result.solidarityContributionAnnual)} solidaridad)`}
                </p>
              </div>
            </div>

            {/* Debunking the bracket myth live */}
            <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 flex items-start gap-3 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p>
                <strong>Desmontando el mito del IRPF:</strong> Aunque tu último euro toque el tramo del{' '}
                <strong>{result.irpfMarginalPct}%</strong>, tu IRPF real sobre el total es solo del{' '}
                <strong>{formatPct(result.irpfEffectivePct)}</strong>. Si te suben{' '}
                <strong>+{formatEur(result.raiseDemo.extraGross)}</strong> brutos al año, te llevarías{' '}
                <strong>+{formatEur(result.raiseDemo.extraNet)} netos extra</strong> al bolsillo.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="no-print w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <Scale className="w-4 h-4" />
              + Añadir esta oferta salarial para comparar
            </button>
          </div>

          {/* Brackets breakdown */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 print-break-inside-avoid">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Cómo se reparte tu base liquidable ({formatEur(result.taxableBaseIrpf)}) por tramos de IRPF
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bracketChart} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
                  <XAxis dataKey="tramo" tick={chartTheme.axisTick} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k €`} tick={chartTheme.axisTick} />
                  <Tooltip
                    cursor={chartTheme.barCursor}
                    contentStyle={chartTheme.tooltipContentStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(val: number) => formatEur(val)}
                  />
                  <Legend />
                  <Bar dataKey="Base en tramo" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Impuesto en tramo" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Cálculo orientativo España 2026 (escala estatal + autonómica media). A la cuota de los tramos se le resta la deducción por mínimo personal/familiar ({formatEur(result.minimumTaxDeduction)}).</span>
            </div>
          </div>
        </div>
      </div>

      <AddToCompareModal
        open={compareOpen}
        defaultName={`Oferta ${formatEur(input.grossAnnualSalary)} brutos (${input.numPays} pagas)`}
        subtitle={`Neto mensual ${formatEur(result.netMonthly)}/paga`}
        onClose={() => setCompareOpen(false)}
        onConfirm={(customName) =>
          addScenario({
            category: 'nomina',
            name: customName,
            subtitle: `${formatEur(input.grossAnnualSalary)} brutos · ${input.numPays} pagas`,
            metrics: [
              { key: 'gross', label: 'Bruto anual', value: result.grossAnnual, formatted: formatEur(result.grossAnnual), better: 'higher' },
              { key: 'netMonthly', label: `Neto por paga (${input.numPays}p)`, value: result.netMonthly, formatted: formatEur(result.netMonthly), better: 'higher' },
              { key: 'netAnnual', label: 'Neto anual total', value: result.netAnnual, formatted: formatEur(result.netAnnual), better: 'higher' },
              { key: 'irpfEff', label: 'IRPF efectivo real', value: result.irpfEffectivePct, formatted: formatPct(result.irpfEffectivePct), better: 'lower', glossaryId: 'irpf-tramos' },
            ],
            chartValues: {
              primaryLabel: 'Neto anual',
              primaryValue: result.netAnnual,
              secondaryLabel: 'IRPF + SS',
              secondaryValue: result.irpfAnnual + result.workerSocialSecurityAnnual,
            },
            highlightNote: `Tipo marginal ${result.irpfMarginalPct}% pero efectivo real del ${formatPct(result.irpfEffectivePct)}.`,
          })
        }
      />
    </div>
  );
};
