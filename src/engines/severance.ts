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
  unfulfilledNoticeDays: number; // Días de preaviso incumplidos (>0 descuenta si baja voluntaria; <0 abona empresa)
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
  pendingVacationDays: number; // Puede ser negativo si disfrutó de más
  vacationSettlement: number;
  extraPaySettlement: number;
  noticeAdjustment: number; // Positivo a favor del trabajador, negativo descuento
  finiquitoGross: number; // Suma salarial (sujeta a SS + IRPF)
  socialSecurityDeduction: number; // ~6,47% orientativo
  irpfDeduction: number;
  finiquitoNetEstimated: number;
  indemnizacionDays: number;
  indemnizacionAmount: number; // Exenta de IRPF hasta límite legal (180.000 €)
  indemnizacionCapped: boolean;
  totalGross: number;
  totalNetEstimated: number;
}

const REFORM_DATE = new Date('2012-02-12T00:00:00');
const POST_REFORM_START = new Date('2012-02-13T00:00:00');
const WORKER_SS_RATE = 0.0648; // 4,70% CC + 1,55% Desempleo + 0,10% FP + 0,13% MEI

function parseDateSafe(str: string): Date {
  const d = new Date(`${str}T00:00:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function diffDaysInclusive(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)) + 1);
}

export function calculateSeverance(input: SeveranceInput): SeveranceResult {
  const start = parseDateSafe(input.startDate);
  const end = parseDateSafe(input.endDate);
  const datesInverted = end < start;
  const validEnd = datesInverted ? start : end;

  const grossAnnual = Math.max(0, input.grossAnnualSalary);
  const dailyGrossSalary = grossAnnual / 365;
  const monthlySalaryForCap = grossAnnual / 12;

  const seniorityDays = diffDaysInclusive(start, validEnd);
  const seniorityYears = seniorityDays / 365;

  // 1. Días trabajados del último mes
  const yearEnd = validEnd.getFullYear();
  const monthEnd = validEnd.getMonth(); // 0-11
  const daysInEndMonth = new Date(yearEnd, monthEnd + 1, 0).getDate();
  const firstDayOfEndMonth = new Date(yearEnd, monthEnd, 1);
  const effectiveMonthStart = start > firstDayOfEndMonth ? start : firstDayOfEndMonth;
  const unpaidMonthDays = diffDaysInclusive(effectiveMonthStart, validEnd);

  // Salario mensual base (sin prorrata si son 14 pagas, o mensual completo si 12)
  const regularMonthlySalary = grossAnnual / input.numPays;
  const unpaidMonthSalary = (regularMonthlySalary / daysInEndMonth) * unpaidMonthDays;

  // 2. Vacaciones devengadas en el año en curso
  const startOfYear = new Date(yearEnd, 0, 1);
  const effectiveYearStart = start > startOfYear ? start : startOfYear;
  const daysWorkedThisYear = diffDaysInclusive(effectiveYearStart, validEnd);
  const isLeap = (yearEnd % 4 === 0 && yearEnd % 100 !== 0) || yearEnd % 400 === 0;
  const daysInYear = isLeap ? 366 : 365;

  const accruedVacationDays = (daysWorkedThisYear / daysInYear) * Math.max(0, input.annualVacationDays);
  const pendingVacationDays = accruedVacationDays - Math.max(0, input.vacationDaysTaken);
  const vacationSettlement = pendingVacationDays * dailyGrossSalary;

  // 3. Parte proporcional de pagas extraordinarias (si 14 pagas)
  let extraPaySettlement = 0;
  if (input.numPays === 14) {
    const oneExtraPay = grossAnnual / 14;
    if (input.extraPayAccrual === 'semestral') {
      // Devengo semestral: Paga verano (1 ene - 30 jun), Paga navidad (1 jul - 31 dic)
      const isFirstHalf = monthEnd < 6;
      const periodStart = isFirstHalf ? new Date(yearEnd, 0, 1) : new Date(yearEnd, 6, 1);
      const periodEnd = isFirstHalf ? new Date(yearEnd, 5, 30) : new Date(yearEnd, 11, 31);
      const effectiveStart = start > periodStart ? start : periodStart;
      const periodTotalDays = diffDaysInclusive(periodStart, periodEnd);
      const workedInPeriod = diffDaysInclusive(effectiveStart, validEnd);
      extraPaySettlement = oneExtraPay * (workedInPeriod / periodTotalDays);
    } else {
      // Devengo anual:
      // Verano devenga del 1 jul año anterior al 30 jun año actual
      // Navidad devenga del 1 ene al 31 dic del año actual
      const summerStart =
        monthEnd < 6 ? new Date(yearEnd - 1, 6, 1) : new Date(yearEnd, 6, 1);
      const effectiveSummerStart = start > summerStart ? start : summerStart;
      const summerDays = Math.min(365, diffDaysInclusive(effectiveSummerStart, validEnd));

      const xmasStart = new Date(yearEnd, 0, 1);
      const effectiveXmasStart = start > xmasStart ? start : xmasStart;
      const xmasDays = Math.min(daysInYear, diffDaysInclusive(effectiveXmasStart, validEnd));

      extraPaySettlement =
        oneExtraPay * (summerDays / 365) + oneExtraPay * (xmasDays / daysInYear);
    }
  }

  // 4. Ajuste por preaviso
  // En baja voluntaria, unfulfilledNoticeDays > 0 descuenta; en despido objetivo, falta de preaviso empresa suma
  const noticeAdjustment =
    input.reason === 'voluntary'
      ? -Math.abs(input.unfulfilledNoticeDays) * dailyGrossSalary
      : Math.abs(input.unfulfilledNoticeDays) * dailyGrossSalary;

  const finiquitoGross = Math.max(
    0,
    unpaidMonthSalary + vacationSettlement + extraPaySettlement + noticeAdjustment
  );

  // Deducciones orientativas sobre conceptos salariales (el finiquito SÍ cotiza y tributa)
  const socialSecurityDeduction = finiquitoGross * WORKER_SS_RATE;
  const irpfDeduction = finiquitoGross * (Math.max(0, Math.min(47, input.irpfPct)) / 100);
  const finiquitoNetEstimated = Math.max(0, finiquitoGross - socialSecurityDeduction - irpfDeduction);

  // 5. Indemnización legal (separada del finiquito)
  let indemnizacionDays = 0;
  let indemnizacionAmount = 0;
  let indemnizacionCapped = false;

  // En derecho laboral español las fracciones de mes en despidos se prorratean por meses completos
  const fullMonthsWorked = Math.max(1, Math.ceil(seniorityDays / 30.4375));
  const yearsForIndemnity = fullMonthsWorked / 12;

  if (input.reason === 'temp_end') {
    indemnizacionDays = yearsForIndemnity * 12;
    indemnizacionAmount = indemnizacionDays * dailyGrossSalary;
  } else if (input.reason === 'objective') {
    indemnizacionDays = yearsForIndemnity * 20;
    const raw = indemnizacionDays * dailyGrossSalary;
    const cap = monthlySalaryForCap * 12;
    if (raw > cap) {
      indemnizacionAmount = cap;
      indemnizacionCapped = true;
    } else {
      indemnizacionAmount = raw;
    }
  } else if (input.reason === 'unfair') {
    if (start < REFORM_DATE) {
      const preDays = diffDaysInclusive(start, validEnd < REFORM_DATE ? validEnd : REFORM_DATE);
      const postDays =
        validEnd >= POST_REFORM_START ? diffDaysInclusive(POST_REFORM_START, validEnd) : 0;
      const preYears = Math.ceil(preDays / 30.4375) / 12;
      const postYears = postDays > 0 ? Math.ceil(postDays / 30.4375) / 12 : 0;

      const preAmount = preYears * 45 * dailyGrossSalary;
      const postAmount = postYears * 33 * dailyGrossSalary;
      indemnizacionDays = preYears * 45 + postYears * 33;

      const cap24 = monthlySalaryForCap * 24;
      const cap42 = monthlySalaryForCap * 42;
      if (preAmount > cap24) {
        indemnizacionAmount = Math.min(preAmount, cap42);
        indemnizacionCapped = preAmount > cap42;
      } else {
        const sum = preAmount + postAmount;
        indemnizacionAmount = Math.min(sum, cap24);
        indemnizacionCapped = sum > cap24;
      }
    } else {
      indemnizacionDays = yearsForIndemnity * 33;
      const raw = indemnizacionDays * dailyGrossSalary;
      const cap = monthlySalaryForCap * 24;
      if (raw > cap) {
        indemnizacionAmount = cap;
        indemnizacionCapped = true;
      } else {
        indemnizacionAmount = raw;
      }
    }
  }

  // Exención de IRPF hasta 180.000 € en indemnización legal obligatoria
  const exemptIndemnizacion = Math.min(180000, indemnizacionAmount);
  const taxableIndemnizacion = Math.max(0, indemnizacionAmount - 180000);
  const indemnizacionNet =
    exemptIndemnizacion + taxableIndemnizacion * (1 - Math.max(0, Math.min(47, input.irpfPct)) / 100);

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
    indemnizacionCapped,
    totalGross: finiquitoGross + indemnizacionAmount,
    totalNetEstimated: finiquitoNetEstimated + indemnizacionNet,
  };
}
