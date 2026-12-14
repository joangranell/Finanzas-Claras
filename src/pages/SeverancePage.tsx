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
import {
  AlertCircle,
  CheckSquare,
  Lightbulb,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  calculateSeverance,
  ExtraPayAccrual,
  SeveranceInput,
  TerminationReason,
} from '../engines/severance';
import { useApp } from '../store/AppContext';
import {
  formatEur,
  getParamDate,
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

const DEFAULTS: SeveranceInput = {
  grossAnnualSalary: 30000,
  numPays: 14,
  extraPayAccrual: 'semestral',
  startDate: '2022-03-01',
  endDate: '2026-06-15',
  reason: 'voluntary',
  annualVacationDays: 30,
  vacationDaysTaken: 6,
  unfulfilledNoticeDays: 0,
  irpfPct: 16,
};

const REASONS: { id: TerminationReason; label: string; sub: string }[] = [
  { id: 'voluntary', label: 'Baja voluntaria', sub: '0 días indemnización' },
  { id: 'temp_end', label: 'Fin contrato temporal', sub: '12 días / año' },
  { id: 'objective', label: 'Despido objetivo', sub: '20 días / año (máx. 12m)' },
  { id: 'unfair', label: 'Despido improcedente', sub: '33 días / año (máx. 24m)' },
];

export const SeverancePage: React.FC = () => {
  const { addScenario, showToast } = useApp();
  const chartTheme = useChartTheme();

  const [input, setInput] = useState<SeveranceInput>(() => {
    const sp = readShareParams('finiquito');
    if (!sp) return DEFAULTS;
    const r = getParamString(sp, 'r', DEFAULTS.reason) as TerminationReason;
    const np = getParamNumber(sp, 'np', DEFAULTS.numPays);
    const acc = getParamString(sp, 'acc', DEFAULTS.extraPayAccrual) as ExtraPayAccrual;
    return {
      grossAnnualSalary: getParamNumber(sp, 'sal', DEFAULTS.grossAnnualSalary, 0, 1000000),
      numPays: np === 12 ? 12 : 14,
      extraPayAccrual: acc === 'annual' ? 'annual' : 'semestral',
      startDate: getParamDate(sp, 'sd', DEFAULTS.startDate),
      endDate: getParamDate(sp, 'ed', DEFAULTS.endDate),
      reason: ['voluntary', 'temp_end', 'objective', 'unfair'].includes(r) ? r : 'voluntary',
      annualVacationDays: getParamNumber(sp, 'av', DEFAULTS.annualVacationDays, 0, 60),
      vacationDaysTaken: getParamNumber(sp, 'vt', DEFAULTS.vacationDaysTaken, 0, 60),
      unfulfilledNoticeDays: getParamNumber(sp, 'un', DEFAULTS.unfulfilledNoticeDays, 0, 60),
      irpfPct: getParamNumber(sp, 'irpf', DEFAULTS.irpfPct, 0, 47),
    };
  });
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [snapshotBeforeWhatIf, setSnapshotBeforeWhatIf] = useState<SeveranceInput | null>(null);

  const update = <K extends keyof SeveranceInput>(key: K, val: SeveranceInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const result = useMemo(() => calculateSeverance(input), [input]);

  const applyWhatIf = (fn: (prev: SeveranceInput) => SeveranceInput) => {
    if (!snapshotBeforeWhatIf) setSnapshotBeforeWhatIf(input);
    setInput((prev) => fn(prev));
  };

  const handleShare = () =>
    shareSimulation(
      'finiquito',
      {
        sal: input.grossAnnualSalary,
        np: input.numPays,
        acc: input.extraPayAccrual,
        sd: input.startDate,
        ed: input.endDate,
        r: input.reason,
        av: input.annualVacationDays,
        vt: input.vacationDaysTaken,
        un: input.unfulfilledNoticeDays,
        irpf: input.irpfPct,
      },
      showToast
    );

  const reasonLabel = REASONS.find((r) => r.id === input.reason)?.label ?? 'Baja';
  const defaultCompareName = `${reasonLabel} · ${formatEur(input.grossAnnualSalary)}/año`;

  const handleConfirmCompare = (customName: string) => {
    addScenario({
      category: 'finiquito',
      name: customName,
      subtitle: `${result.seniorityYears.toFixed(1)} años de antigüedad · ${input.numPays} pagas`,
      metrics: [
        {
          key: 'finiquitoGross',
          label: 'Finiquito bruto (tributable)',
          value: result.finiquitoGross,
          formatted: formatEur(result.finiquitoGross),
          better: 'higher',
          glossaryId: 'finiquito-vs-indemnizacion',
        },
        {
          key: 'finiquitoNet',
          label: 'Finiquito neto estimado',
          value: result.finiquitoNetEstimated,
          formatted: formatEur(result.finiquitoNetEstimated),
          better: 'higher',
        },
        {
          key: 'indemnizacion',
          label: 'Indemnización (exenta IRPF*)',
          value: result.indemnizacionAmount,
          formatted: formatEur(result.indemnizacionAmount),
          better: 'higher',
          glossaryId: 'finiquito-vs-indemnizacion',
        },
        {
          key: 'totalGross',
          label: 'Total bruto liquidación',
          value: result.totalGross,
          formatted: formatEur(result.totalGross),
          better: 'higher',
        },
        {
          key: 'totalNet',
          label: 'Total neto estimado a recibir',
          value: result.totalNetEstimated,
          formatted: formatEur(result.totalNetEstimated),
          better: 'higher',
        },
      ],
      chartValues: {
        primaryLabel: 'Finiquito neto',
        primaryValue: result.finiquitoNetEstimated,
        secondaryLabel: 'Indemnización',
        secondaryValue: result.indemnizacionAmount,
      },
      highlightNote: `${reasonLabel}: ${result.pendingVacationDays.toFixed(1)} días de vacaciones pendientes y ${result.indemnizacionDays.toFixed(1)} días de indemnización.`,
    });
  };

  const barData = [
    { name: 'Último mes', valor: Math.max(0, Math.round(result.unpaidMonthSalary)), color: '#0f766e' },
    { name: 'Vacaciones', valor: Math.max(0, Math.round(result.vacationSettlement)), color: '#14b8a6' },
    { name: 'Pagas extra', valor: Math.max(0, Math.round(result.extraPaySettlement)), color: '#6366f1' },
    { name: 'Indemnización', valor: Math.max(0, Math.round(result.indemnizacionAmount)), color: '#f59e0b' },
  ].filter((d) => d.valor > 0);

  return (
    <div className="space-y-6">
      <SimulatorHeader
        badge="Simulador Core · Laboral España"
        title="Simulador de Finiquitos e Indemnización"
        description="Aprende a distinguir qué es el finiquito (siempre tuyo) y qué es la indemnización, desglosado partida por partida y con estimación neta."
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
            id: 'obj',
            label: '¿Y si es despido objetivo (20 días)?',
            apply: () => applyWhatIf((p) => ({ ...p, reason: 'objective' })),
          },
          {
            id: 'unfair',
            label: '¿Y si es despido improcedente (33 días)?',
            apply: () => applyWhatIf((p) => ({ ...p, reason: 'unfair' })),
          },
          {
            id: 'noVac',
            label: '¿Y si no he gastado vacaciones este año?',
            apply: () => applyWhatIf((p) => ({ ...p, vacationDaysTaken: 0 })),
          },
          {
            id: 'noNotice',
            label: '¿Y si dimito sin dar 15 días de preaviso?',
            apply: () =>
              applyWhatIf((p) => ({ ...p, reason: 'voluntary', unfulfilledNoticeDays: 15 })),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* INPUTS */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Motivo de la finalización
                </span>
                <ConceptBadge glossaryId="finiquito-vs-indemnizacion" label="Finiquito vs Indemnización" compact />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {REASONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={input.reason === r.id}
                    onClick={() => update('reason', r.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      input.reason === r.id
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-teal-600'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold">{r.label}</span>
                    <span
                      className={`block text-[11px] ${
                        input.reason === r.id ? 'text-teal-50' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {r.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <SmartSlider
              label="Salario bruto anual"
              value={input.grossAnnualSalary}
              onChange={(v) => update('grossAnnualSalary', v)}
              min={15876}
              max={100000}
              step={500}
              unit="€/año"
              hint={`Salario diario bruto: ${formatEur(result.dailyGrossSalary, 2)}/día`}
              presets={[
                { label: '22.000 €', value: 22000 },
                { label: '30.000 €', value: 30000 },
                { label: '42.000 €', value: 42000 },
                { label: '60.000 €', value: 60000 },
              ]}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sev-start-date"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Fecha inicio contrato
                </label>
                <input
                  id="sev-start-date"
                  type="date"
                  value={input.startDate}
                  onChange={(e) => update('startDate', e.target.value)}
                  className="w-full py-2 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="sev-end-date"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Fecha último día trabajado
                </label>
                <input
                  id="sev-end-date"
                  type="date"
                  value={input.endDate}
                  onChange={(e) => update('endDate', e.target.value)}
                  className="w-full py-2 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
            </div>

            {result.datesInverted && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs font-semibold text-rose-800 dark:text-rose-200"
              >
                La fecha de baja es anterior a la fecha de inicio del contrato. Ajusta las fechas para obtener un cálculo real.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  Número de pagas
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {([12, 14] as const).map((np) => (
                    <button
                      key={np}
                      type="button"
                      onClick={() => update('numPays', np)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        input.numPays === np
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {np} pagas {np === 12 ? '(prorr.)' : '(+2 extra)'}
                    </button>
                  ))}
                </div>
              </div>

              {input.numPays === 14 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Devengo pagas extra
                    </label>
                    <ConceptBadge glossaryId="devengo-pagas" label="?" compact />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'semestral', label: 'Semestral' },
                        { id: 'annual', label: 'Anual' },
                      ] as const
                    ).map((ac) => (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() => update('extraPayAccrual', ac.id)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          input.extraPayAccrual === ac.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {ac.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Vacaciones, preaviso e IRPF
            </h2>

            <SmartSlider
              label="Días de vacaciones disfrutados este año"
              value={input.vacationDaysTaken}
              onChange={(v) => update('vacationDaysTaken', v)}
              min={0}
              max={35}
              step={1}
              unit="días"
              hint={`Generados hasta tu baja: ${result.accruedVacationDays.toFixed(1)} días (sobre ${input.annualVacationDays} naturales/año)`}
            />

            <SmartSlider
              label={
                input.reason === 'voluntary'
                  ? 'Días de preaviso incumplidos (te descuentan)'
                  : 'Días de preaviso incumplidos por la empresa (te abonan)'
              }
              value={input.unfulfilledNoticeDays}
              onChange={(v) => update('unfulfilledNoticeDays', v)}
              min={0}
              max={30}
              step={1}
              unit="días"
            />

            <SmartSlider
              label="Retención orientativa de IRPF en tu nómina"
              value={input.irpfPct}
              onChange={(v) => update('irpfPct', v)}
              min={0}
              max={42}
              step={1}
              unit="%"
              glossaryId="irpf-tramos"
              hint="Solo se aplica al finiquito salarial, no a la indemnización legal"
            />
          </div>
        </div>

        {/* RESULTS */}
        <div className="lg:col-span-6 space-y-5 lg:sticky lg:top-20">
          <div className="rounded-3xl bg-gradient-to-br from-amber-50/70 via-white to-white dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900 border border-amber-200/80 dark:border-amber-800/60 p-6 shadow-md space-y-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Total neto estimado a recibir
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {formatEur(result.totalNetEstimated)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Total bruto: <strong className="font-mono text-slate-800 dark:text-slate-200">{formatEur(result.totalGross)}</strong> · Antigüedad:{' '}
                  <strong>{result.seniorityYears.toFixed(2)} años</strong>
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-slate-900 dark:bg-slate-800 text-white">
                {reasonLabel}
              </span>
            </div>

            {/* Two clear blocks: Finiquito vs Indemnización */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <p className="text-xs font-extrabold text-teal-800 dark:text-teal-400 uppercase">
                  1. Finiquito (siempre tuyo)
                </p>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                  {formatEur(result.finiquitoNetEstimated)}
                  <span className="text-xs font-sans font-semibold text-slate-600 dark:text-slate-400 ml-1">neto est.</span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Bruto {formatEur(result.finiquitoGross)} − SS ({formatEur(result.socialSecurityDeduction)}) − IRPF ({formatEur(result.irpfDeduction)})
                </p>
              </div>

              <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 space-y-1">
                <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300 uppercase">
                  2. Indemnización legal
                </p>
                <p className="text-2xl font-extrabold font-mono text-amber-950 dark:text-amber-200">
                  {formatEur(result.indemnizacionNet)}
                  {result.indemnizacionIrpfDeduction > 0 && (
                    <span className="text-xs font-sans font-semibold text-amber-800 dark:text-amber-300 ml-1">neto est.</span>
                  )}
                </p>
                <p className="text-[11px] text-amber-900 dark:text-amber-300">
                  {result.indemnizacionAmount <= 0
                    ? 'No corresponde en baja voluntaria'
                    : result.indemnizacionExempt
                      ? `${result.indemnizacionDays.toFixed(1)} días · Exenta de IRPF (hasta 180.000 €)${result.indemnizacionCapped ? ' · Tope legal aplicado' : ''}`
                      : `${result.indemnizacionDays.toFixed(1)} días · Bruto ${formatEur(result.indemnizacionAmount)} − IRPF ${formatEur(result.indemnizacionIrpfDeduction)} (fin temporal tributa IRPF)`}
                </p>
              </div>
            </div>

            {/* Line-by-line breakdown */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-xs sm:text-sm">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Desglose partida por partida (bruto)
              </p>
              <div className="flex justify-between">
                <span>Días trabajados del último mes ({result.unpaidMonthDays} días)</span>
                <strong className="font-mono">{formatEur(result.unpaidMonthSalary)}</strong>
              </div>
              <div className="flex justify-between">
                <span>
                  Vacaciones {result.pendingVacationDays >= 0 ? 'pendientes' : 'disfrutadas de más'} ({result.pendingVacationDays.toFixed(1)} días)
                </span>
                <strong className={`font-mono ${result.vacationSettlement < 0 ? 'text-rose-600' : ''}`}>
                  {formatEur(result.vacationSettlement)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Parte proporcional pagas extra ({input.numPays === 14 ? input.extraPayAccrual : 'prorrateadas'})</span>
                <strong className="font-mono">{formatEur(result.extraPaySettlement)}</strong>
              </div>
              {result.noticeAdjustment !== 0 && (
                <div className="flex justify-between">
                  <span>Ajuste por preaviso ({input.unfulfilledNoticeDays} días)</span>
                  <strong className={`font-mono ${result.noticeAdjustment < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatEur(result.noticeAdjustment)}
                  </strong>
                </div>
              )}
              {result.indemnizacionAmount > 0 && (
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-bold text-amber-800 dark:text-amber-300">
                  <span>Indemnización ({result.indemnizacionDays.toFixed(1)} días)</span>
                  <span className="font-mono">{formatEur(result.indemnizacionAmount)}</span>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Recuerda:</strong> Si te quedan <strong>{Math.max(0, result.pendingVacationDays).toFixed(0)} días</strong> de vacaciones sin disfrutar y vas a pedir el paro (en despido o fin temporal), esos días se cotizan y el paro empezará a contar una vez transcurran.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="no-print w-full py-3 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Scale className="w-4 h-4" />
              + Añadir este escenario para comparar
            </button>
          </div>

          {/* Chart */}
          {barData.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
                Peso de cada concepto en tu liquidación (bruto)
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 5, right: 12, left: 4, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} opacity={0.45} />
                    <XAxis dataKey="name" tick={chartTheme.axisTick} />
                    <YAxis
                      width={60}
                      tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k €` : `${v} €`)}
                      tick={chartTheme.axisTick}
                    />
                    <Tooltip
                      cursor={chartTheme.barCursor}
                      contentStyle={chartTheme.tooltipContentStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      formatter={(val: number) => formatEur(val)}
                    />
                    <Bar dataKey="valor" radius={[8, 8, 0, 0]} maxBarSize={52}>
                      {barData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Practical checklist before signing */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-teal-600" />
              Guía práctica: qué hacer antes de firmar el finiquito
            </h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Si tienes dudas sobre las cifras o aún no has recibido la transferencia, escribe <strong>"NO CONFORME"</strong>, la fecha real y tu firma en todas las copias.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Tienes un plazo legal de <strong>20 días hábiles</strong> para impugnar un despido y de <strong>1 año</strong> para reclamar cantidades salariales impagadas.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span><em>Aviso orientativo:</em> Basado en el Estatuto de los Trabajadores. Tu convenio colectivo puede mejorar días de vacaciones, pagas extra o plazos de preaviso.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <AddToCompareModal
        open={compareModalOpen}
        defaultName={defaultCompareName}
        subtitle={`Neto estimado ${formatEur(result.totalNetEstimated)} (${reasonLabel})`}
        onClose={() => setCompareModalOpen(false)}
        onConfirm={handleConfirmCompare}
      />
    </div>
  );
};
