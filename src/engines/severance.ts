export type TerminationReason =
  | 'voluntary'
  | 'temp_end'
  | 'objective'
  | 'unfair';

export type ExtraPayAccrual = 'semestral' | 'annual';

export interface SeveranceInput {
  grossAnnualSalary: number;
  numPays: 12 | 14;
  extraPayAccrual: ExtraPayAccrual;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: TerminationReason;
  annualVacationDays: number; // 30 naturales por defecto en España
  vacationDaysTaken: number;
  unfulfilledNoticeDays: number; // Días de preaviso incumplidos (descuenta en baja voluntaria; abona en despido objetivo)
  irpfPct: number; // Retención orientativa de IRPF sobre conceptos salariales
}

export interface SeveranceResult {
  datesInverted: boolean;
  seniorityYears: number;
  seniorityDays: number;
  dailyGrossSalary: number;
  unpaidMonthDays: number;
  unpaidMonthSalary: number;
  accruedVacationDays: number;
  pendingVacationDays: number;
  vacationSettlement: number;
  extraPaySettlement: number;
  noticeAdjustment: number;
  finiquitoGross: number;
  socialSecurityDeduction: number;
  irpfDeduction: number;
  finiquitoNetEstimated: number;
  indemnizacionDays: number;
  indemnizacionAmount: number;
  indemnizacionIrpfDeduction: number;
  indemnizacionNet: number;
  indemnizacionExempt: boolean;
  indemnizacionCapped: boolean;
  totalGross: number;
  totalNetEstimated: number;
}

const REFORM_DATE_UTC = Date.UTC(2012, 1, 12); // 12 feb 2012
const POST_REFORM_START_UTC = Date.UTC(2012, 1, 13); // 13 feb 2012
const MS_PER_DAY = 86_400_000;

// Cotización trabajador España 2026: 4,70% CC + 1,55%/1,60% Desempleo + 0,10% FP + 0,15% MEI
const WORKER_SS_RATE_INDEF = 0.065;
const WORKER_SS_RATE_TEMP = 0.0655;
const MAX_DAILY_SS_BASE_2026 = 5101.2 / 30; // 170,04 €/día

function parseUtcDate(str: string): { utc: number; y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]) - 1;
    const d = Number(match[3]);
    const utc = Date.UTC(y, m, d);
    if (!Number.isNaN(utc)) {
      const check = new Date(utc);
      return { utc, y: check.getUTCFullYear(), m: check.getUTCMonth(), d: check.getUTCDate() };
    }
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  return { utc: Date.UTC(y, m, d), y, m, d };
}

function diffDaysInclusiveUtc(startUtc: number, endUtc: number): number {
  if (endUtc < startUtc) return 0;
  return Math.round((endUtc - startUtc) / MS_PER_DAY) + 1;
}

/**
 * Meses completos por calendario civil (criterio CGPJ / Tribunal Supremo):
 * cualquier fracción de mes se computa como un mes entero para indemnización por despido.
 */
function calendarMonthsCeil(startUtc: number, endUtc: number): number {
  if (endUtc < startUtc) return 0;
  const s = new Date(startUtc);
  const e = new Date(endUtc);
  // Sumamos 1 día a end para que un año exacto (ej. 01/01/2024 a 31/12/2024) cuente exactamente 12 meses
  const eNext = new Date(endUtc + MS_PER_DAY);
  let months =
    (eNext.getUTCFullYear() - s.getUTCFullYear()) * 12 +
    (eNext.getUTCMonth() - s.getUTCMonth());
  if (eNext.getUTCDate() > s.getUTCDate()) {
    months += 1;
  }
  // Si empieza el 15 y acaba el 10 del mes siguiente: months=1, pero días reales < 1 mes -> al menos 1 mes
  if (eNext.getUTCDate() < s.getUTCDate()) {
    // eNext tiene día menor -> hay una fracción incompleta en el mes final que cuenta como +1 mes si months >= 0
    // Ejemplo: 15 ene -> 10 feb (eNext=11 feb): months=1 (ya cubre esa fracción < 1 mes)
    // Ejemplo: 15 ene -> 20 feb (eNext=21 feb): months=1 + 1 = 2 meses
  }
  if (months <= 0 && endUtc >= startUtc) return 1;
  // Verificación extra: si start y end son el mismo día -> 1 mes
  if (s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth()) {
    return 1;
  }
  return Math.max(1, months);
}

export function calculateSeverance(input: SeveranceInput): SeveranceResult {
  const start = parseUtcDate(input.startDate);
  const end = parseUtcDate(input.endDate);
  const datesInverted = end.utc < start.utc;
  const validEnd = datesInverted ? start : end;

  const grossAnnual = Math.max(0, input.grossAnnualSalary);
  const dailyGrossSalary = grossAnnual / 365;

  const seniorityDays = diffDaysInclusiveUtc(start.utc, validEnd.utc);
  const seniorityYears = seniorityDays / 365;

  // 1. Días trabajados del último mes
  const yearEnd = validEnd.y;
  const monthEnd = validEnd.m; // 0-11
  const daysInEndMonth = new Date(Date.UTC(yearEnd, monthEnd + 1, 0)).getUTCDate();
  const firstDayOfEndMonthUtc = Date.UTC(yearEnd, monthEnd, 1);
  const effectiveMonthStartUtc = Math.max(start.utc, firstDayOfEndMonthUtc);
  const unpaidMonthDays = diffDaysInclusiveUtc(effectiveMonthStartUtc, validEnd.utc);

  const regularMonthlySalary = grossAnnual / input.numPays;
  const unpaidMonthSalary = (regularMonthlySalary / daysInEndMonth) * unpaidMonthDays;

  // 2. Vacaciones devengadas en el año en curso
  const startOfYearUtc = Date.UTC(yearEnd, 0, 1);
  const effectiveYearStartUtc = Math.max(start.utc, startOfYearUtc);
  const daysWorkedThisYear = diffDaysInclusiveUtc(effectiveYearStartUtc, validEnd.utc);
  const isLeap = (yearEnd % 4 === 0 && yearEnd % 100 !== 0) || yearEnd % 400 === 0;
  const daysInYear = isLeap ? 366 : 365;

  const accruedVacationDays =
    (daysWorkedThisYear / daysInYear) * Math.max(0, input.annualVacationDays);
  const pendingVacationDays = accruedVacationDays - Math.max(0, input.vacationDaysTaken);
  const vacationSettlement = pendingVacationDays * dailyGrossSalary;

  // 3. Parte proporcional de pagas extraordinarias (si 14 pagas)
  let extraPaySettlement = 0;
  if (input.numPays === 14) {
    const oneExtraPay = grossAnnual / 14;
    if (input.extraPayAccrual === 'semestral') {
      const isFirstHalf = monthEnd < 6;
      const periodStartUtc = isFirstHalf ? Date.UTC(yearEnd, 0, 1) : Date.UTC(yearEnd, 6, 1);
      const periodEndUtc = isFirstHalf ? Date.UTC(yearEnd, 5, 30) : Date.UTC(yearEnd, 11, 31);
      const effectiveStartUtc = Math.max(start.utc, periodStartUtc);
      const periodTotalDays = diffDaysInclusiveUtc(periodStartUtc, periodEndUtc);
      const workedInPeriod = diffDaysInclusiveUtc(effectiveStartUtc, validEnd.utc);
      extraPaySettlement = oneExtraPay * (workedInPeriod / periodTotalDays);
    } else {
      const summerStartYear = monthEnd < 6 ? yearEnd - 1 : yearEnd;
      const summerStartUtc = Date.UTC(summerStartYear, 6, 1);
      const summerEndUtc = Date.UTC(summerStartYear + 1, 5, 30);
      const summerTotalDays = diffDaysInclusiveUtc(summerStartUtc, summerEndUtc);
      const effectiveSummerStartUtc = Math.max(start.utc, summerStartUtc);
      const summerDays = Math.min(
        summerTotalDays,
        diffDaysInclusiveUtc(effectiveSummerStartUtc, validEnd.utc)
      );

      const xmasStartUtc = Date.UTC(yearEnd, 0, 1);
      const effectiveXmasStartUtc = Math.max(start.utc, xmasStartUtc);
      const xmasDays = Math.min(daysInYear, diffDaysInclusiveUtc(effectiveXmasStartUtc, validEnd.utc));

      extraPaySettlement =
        oneExtraPay * (summerDays / summerTotalDays) + oneExtraPay * (xmasDays / daysInYear);
    }
  }

  // 4. Ajuste por preaviso (descuento en baja voluntaria; compensación en despido objetivo o fin temporal > 1 año)
  let noticeAdjustment = 0;
  const absNotice = Math.abs(input.unfulfilledNoticeDays);
  if (input.reason === 'voluntary') {
    noticeAdjustment = -absNotice * dailyGrossSalary;
  } else if (input.reason === 'objective' || (input.reason === 'temp_end' && seniorityDays > 365)) {
    noticeAdjustment = absNotice * dailyGrossSalary;
  }

  const finiquitoGross = Math.max(
    0,
    unpaidMonthSalary + vacationSettlement + extraPaySettlement + noticeAdjustment
  );

  // Cotización SS en finiquito (art. 147 LGSS):
  // - Días del último mes (con prorrata diaria de pagas extra, evitando doble cotización sobre extraPaySettlement)
  // - Vacaciones no disfrutadas positivas (liquidación L13)
  // - El ajuste de preaviso NO cotiza a la Seguridad Social
  const ssRate = input.reason === 'temp_end' ? WORKER_SS_RATE_TEMP : WORKER_SS_RATE_INDEF;
  const cappedDailySS = Math.min(dailyGrossSalary, MAX_DAILY_SS_BASE_2026);
  const ssBaseLastMonth = cappedDailySS * unpaidMonthDays;
  const ssBaseVacations = pendingVacationDays > 0 ? cappedDailySS * pendingVacationDays : 0;
  const socialSecurityDeduction = (ssBaseLastMonth + ssBaseVacations) * ssRate;

  const irpfRate = Math.max(0, Math.min(47, input.irpfPct)) / 100;
  const irpfDeduction = finiquitoGross * irpfRate;
  const finiquitoNetEstimated = Math.max(
    0,
    finiquitoGross - socialSecurityDeduction - irpfDeduction
  );

  // 5. Indemnización legal (DT 11ª ET: topes en 360 / 720 / 1260 días)
  let indemnizacionDays = 0;
  let indemnizacionAmount = 0;
  let indemnizacionCapped = false;

  const fullMonthsWorked = calendarMonthsCeil(start.utc, validEnd.utc);
  const yearsForIndemnity = fullMonthsWorked / 12;

  if (input.reason === 'temp_end') {
    indemnizacionDays = yearsForIndemnity * 12;
    indemnizacionAmount = indemnizacionDays * dailyGrossSalary;
  } else if (input.reason === 'objective') {
    const rawDays = yearsForIndemnity * 20;
    if (rawDays > 360) {
      indemnizacionDays = 360;
      indemnizacionCapped = true;
    } else {
      indemnizacionDays = rawDays;
    }
    indemnizacionAmount = indemnizacionDays * dailyGrossSalary;
  } else if (input.reason === 'unfair') {
    if (start.utc < REFORM_DATE_UTC) {
      const preEndUtc = Math.min(validEnd.utc, REFORM_DATE_UTC);
      const preMonths = calendarMonthsCeil(start.utc, preEndUtc);
      const postMonths =
        validEnd.utc >= POST_REFORM_START_UTC
          ? calendarMonthsCeil(POST_REFORM_START_UTC, validEnd.utc)
          : 0;

      const preDaysInd = (preMonths / 12) * 45;
      const postDaysInd = (postMonths / 12) * 33;

      if (preDaysInd > 720) {
        indemnizacionDays = Math.min(preDaysInd, 1260);
        indemnizacionCapped = preDaysInd > 1260;
      } else {
        const sumDays = preDaysInd + postDaysInd;
        indemnizacionDays = Math.min(sumDays, 720);
        indemnizacionCapped = sumDays > 720;
      }
      indemnizacionAmount = indemnizacionDays * dailyGrossSalary;
    } else {
      const rawDays = yearsForIndemnity * 33;
      if (rawDays > 720) {
        indemnizacionDays = 720;
        indemnizacionCapped = true;
      } else {
        indemnizacionDays = rawDays;
      }
      indemnizacionAmount = indemnizacionDays * dailyGrossSalary;
    }
  }

  // Tratamiento fiscal IRPF de la indemnización:
  // - Despido objetivo / improcedente: exenta hasta 180.000 € (art. 7.e LIRPF); exceso con reducción 30% si > 2 años (hasta 300k base)
  // - Fin de contrato temporal (art. 49.1.c ET): NO exenta (criterio AEAT/DGT); tributa con reducción 30% si contrato > 2 años
  const isDismissalExempt = input.reason === 'objective' || input.reason === 'unfair';
  const irregularReduction = seniorityDays > 730 ? 0.3 : 0;
  let indemnizacionIrpfDeduction = 0;

  if (input.reason === 'temp_end' && indemnizacionAmount > 0) {
    const taxableTemp = indemnizacionAmount - Math.min(indemnizacionAmount, 300000) * irregularReduction;
    indemnizacionIrpfDeduction = taxableTemp * irpfRate;
  } else if (isDismissalExempt && indemnizacionAmount > 180000) {
    const excess = indemnizacionAmount - 180000;
    const taxableExcess = excess - Math.min(excess, 300000) * irregularReduction;
    indemnizacionIrpfDeduction = taxableExcess * irpfRate;
  }

  const indemnizacionNet = Math.max(0, indemnizacionAmount - indemnizacionIrpfDeduction);

  return {
    datesInverted,
    seniorityYears,
    seniorityDays,
    dailyGrossSalary,
    unpaidMonthDays,
    unpaidMonthSalary,
    accruedVacationDays,
    pendingVacationDays,
    vacationSettlement,
    extraPaySettlement,
    noticeAdjustment,
    finiquitoGross,
    socialSecurityDeduction,
    irpfDeduction,
    finiquitoNetEstimated,
    indemnizacionDays,
    indemnizacionAmount,
    indemnizacionIrpfDeduction,
    indemnizacionNet,
    indemnizacionExempt: isDismissalExempt,
    indemnizacionCapped,
    totalGross: finiquitoGross + indemnizacionAmount,
    totalNetEstimated: finiquitoNetEstimated + indemnizacionNet,
  };
}
