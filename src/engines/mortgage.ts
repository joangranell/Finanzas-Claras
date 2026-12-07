import { calculateEffectiveTAE, calculateMonthlyPayment } from './financialMath';

export type MortgageType = 'fixed' | 'variable' | 'mixed';
export type PropertyType = 'second_hand' | 'new_build';

export interface AutonomousCommunityTax {
  id: string;
  name: string;
  itpPct: number; // Segunda mano (tipo general orientativo)
  ajdPct: number; // Obra nueva (AJD general orientativo, además del 10% IVA)
}

export const SPAIN_REGIONS: AutonomousCommunityTax[] = [
  { id: 'madrid', name: 'Comunidad de Madrid', itpPct: 6.0, ajdPct: 0.75 },
  { id: 'cataluna', name: 'Cataluña', itpPct: 10.0, ajdPct: 1.5 },
  { id: 'andalucia', name: 'Andalucía', itpPct: 7.0, ajdPct: 1.2 },
  { id: 'valencia', name: 'Comunitat Valenciana', itpPct: 10.0, ajdPct: 1.5 },
  { id: 'galicia', name: 'Galicia', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'pais_vasco', name: 'País Vasco', itpPct: 4.0, ajdPct: 0.5 },
  { id: 'canarias', name: 'Canarias (IGIC 6,5%)', itpPct: 6.5, ajdPct: 0.75 },
  { id: 'aragon', name: 'Aragón', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'castilla_leon', name: 'Castilla y León', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'castilla_mancha', name: 'Castilla-La Mancha', itpPct: 9.0, ajdPct: 1.5 },
  { id: 'murcia', name: 'Región de Murcia', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'asturias', name: 'Asturias', itpPct: 8.0, ajdPct: 1.2 },
  { id: 'baleares', name: 'Illes Balears', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'navarra', name: 'Navarra', itpPct: 6.0, ajdPct: 0.5 },
  { id: 'extremadura', name: 'Extremadura', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'cantabria', name: 'Cantabria', itpPct: 9.0, ajdPct: 1.5 },
  { id: 'la_rioja', name: 'La Rioja', itpPct: 7.0, ajdPct: 1.0 },
];

export interface MortgageInput {
  propertyPrice: number;
  savings: number; // Ahorro total disponible del usuario (cubre entrada + gastos)
  years: number;
  type: MortgageType;
  fixedTinPct: number; // TIN para fija o tramo fijo de mixta
  euriborPct: number; // Euríbor actual estimado
  spreadPct: number; // Diferencial sobre Euríbor
  mixedFixedYears: number; // Años a tipo fijo en hipoteca mixta
  propertyType: PropertyType;
  regionId: string;
  openingFeePct: number; // Comisión de apertura (%)
  annualLinkedCosts: number; // Coste anual de seguros/productos vinculados (€)
  monthlyNetIncome: number; // Ingresos netos del hogar (para tasa de esfuerzo)
}

export interface MortgageYearRow {
  year: number;
  tinAppliedPct: number;
  monthlyPayment: number;
  annualPrincipal: number;
  annualInterest: number;
  endingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
}

export interface StressScenario {
  label: string;
  euriborDelta: number;
  newEuriborPct: number;
  newMonthlyPayment: number;
  monthlyDiff: number;
}

export interface EarlyRepaymentPreview {
  extraAmount: number;
  atYear: number;
  remainingBalanceAtYear: number;
  reduceQuotaNewPayment: number;
  reduceQuotaMonthlySavings: number;
  reduceQuotaInterestSaved: number;
  reduceTermMonthsSaved: number;
  reduceTermInterestSaved: number;
}

export interface MortgageResult {
  loanAmount: number;
  ltvPct: number;
  downPayment: number;
  taxesAmount: number;
  otherBuyingCosts: number; // Notaría, registro, gestoría, tasación
  totalBuyingExpenses: number;
  totalInitialCashNeeded: number; // 20% mínimo orientativo o entrada real + gastos
  savingsShortfall: number; // > 0 si los ahorros no alcanzan ni para gastos
  openingFeeAmount: number;
  effectiveMixedFixedYears: number;
  initialMonthlyPayment: number;
  variablePhaseMonthlyPayment: number | null; // Solo relevante en mixta
  initialTinPct: number;
  variableTinPct: number | null;
  estimatedTaePct: number;
  totalInterest: number;
  totalLinkedCosts: number;
  totalPaidToBank: number; // Capital + intereses + apertura + vinculados
  totalCostOfPurchase: number; // Precio + gastos compra + intereses + comisiones + vinculados
  effortRatioPct: number; // % cuota inicial sobre ingresos netos
  yearlySchedule: MortgageYearRow[];
  stressScenarios: StressScenario[];
  earlyRepaymentExample: EarlyRepaymentPreview;
}

export function calculateMortgage(input: MortgageInput): MortgageResult {
  const region = SPAIN_REGIONS.find((r) => r.id === input.regionId) ?? SPAIN_REGIONS[0];
  const price = Math.max(0, input.propertyPrice);
  const years = Math.max(1, Math.min(40, Math.round(input.years)));
  const totalMonths = years * 12;

  // Impuestos y gastos de compraventa orientativos en España
  const ivaPct = input.regionId === 'canarias' ? 6.5 : 10.0;
  const taxesAmount =
    input.propertyType === 'second_hand'
      ? price * (region.itpPct / 100)
      : price * ((ivaPct + region.ajdPct) / 100);

  // Notaría + Registro + Gestoría + Tasación (aprox 1.800 € - 2.600 € según valor)
  const notaryAndRegistry = Math.min(3500, Math.max(1500, price * 0.008));
  const appraisal = 400; // Tasación homologada
  const otherBuyingCosts = notaryAndRegistry + appraisal;
  const totalBuyingExpenses = taxesAmount + otherBuyingCosts;

  // Del ahorro disponible, primero se pagan los gastos de compra; el resto va a la entrada
  const usableForDownPayment = Math.max(0, input.savings - totalBuyingExpenses);
  const downPayment = Math.min(price, usableForDownPayment);
  const loanAmount = Math.max(0, price - downPayment);
  const ltvPct = price > 0 ? (loanAmount / price) * 100 : 0;
  const savingsShortfall = Math.max(0, totalBuyingExpenses - input.savings);
  const totalInitialCashNeeded = price * 0.2 + totalBuyingExpenses;

  const openingFeeAmount = loanAmount * (Math.max(0, input.openingFeePct) / 100);
  const variableTin = Math.max(0, input.euriborPct + input.spreadPct);

  const initialTinPct =
    input.type === 'variable' ? variableTin : Math.max(0, input.fixedTinPct);

  const mixedFixedMonths =
    input.type === 'mixed'
      ? totalMonths <= 12
        ? totalMonths
        : Math.min(totalMonths - 12, Math.max(12, Math.round(input.mixedFixedYears) * 12))
      : 0;
  const effectiveMixedFixedYears = Math.round(mixedFixedMonths / 12);

  let balance = loanAmount;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;

  const monthlyCashflows: number[] = [];
  const yearlySchedule: MortgageYearRow[] = [];

  const monthlyLinked = Math.max(0, input.annualLinkedCosts) / 12;
  let initialMonthlyPayment = 0;
  let variablePhaseMonthlyPayment: number | null = null;

  for (let y = 1; y <= years; y++) {
    let annualPrincipal = 0;
    let annualInterest = 0;
    let lastMonthPayment = 0;
    let yearTin = initialTinPct;

    for (let mInYear = 1; mInYear <= 12; mInYear++) {
      const mGlobal = (y - 1) * 12 + mInYear;
      const remainingMonths = totalMonths - mGlobal + 1;

      const currentTin =
        input.type === 'fixed'
          ? initialTinPct
          : input.type === 'variable'
            ? variableTin
            : mGlobal <= mixedFixedMonths
              ? initialTinPct
              : variableTin;

      yearTin = currentTin;

      if (balance <= 0.01) {
        monthlyCashflows.push(0);
        continue;
      }

      const payment = calculateMonthlyPayment(balance, currentTin, remainingMonths);
      if (mGlobal === 1) initialMonthlyPayment = payment;
      if (input.type === 'mixed' && mGlobal === mixedFixedMonths + 1) {
        variablePhaseMonthlyPayment = payment;
      }

      const monthlyRate = currentTin / 100 / 12;
      const interestMonth = balance * monthlyRate;
      const principalMonth = Math.min(balance, payment - interestMonth);

      balance = Math.max(0, balance - principalMonth);
      annualInterest += interestMonth;
      annualPrincipal += principalMonth;
      cumulativeInterest += interestMonth;
      cumulativePrincipal += principalMonth;
      lastMonthPayment = payment;

      monthlyCashflows.push(principalMonth + interestMonth + monthlyLinked);
    }

    yearlySchedule.push({
      year: y,
      tinAppliedPct: yearTin,
      monthlyPayment: lastMonthPayment,
      annualPrincipal,
      annualInterest,
      endingBalance: balance,
      cumulativeInterest,
      cumulativePrincipal,
    });
  }

  // Cálculo de TAE real incluyendo apertura, tasación y coste de productos vinculados
  const netLoanReceived = loanAmount - openingFeeAmount - appraisal;
  const estimatedTaePct =
    loanAmount <= 0 || netLoanReceived <= 0
      ? 0
      : calculateEffectiveTAE(netLoanReceived, monthlyCashflows);

  const totalLinkedCosts = Math.max(0, input.annualLinkedCosts) * years;
  const totalPaidToBank = loanAmount + cumulativeInterest + openingFeeAmount + totalLinkedCosts;
  const totalCostOfPurchase = price + totalBuyingExpenses + cumulativeInterest + openingFeeAmount + totalLinkedCosts;
  const effortRatioPct =
    input.monthlyNetIncome > 0 ? (initialMonthlyPayment / input.monthlyNetIncome) * 100 : 0;

  // Escenarios de estrés de Euríbor (para variable y mixta)
  const stressBaseBalance =
    input.type === 'mixed' && mixedFixedMonths > 0
      ? (yearlySchedule[Math.min(yearlySchedule.length - 1, Math.round(mixedFixedMonths / 12) - 1)]
          ?.endingBalance ?? loanAmount)
      : loanAmount;
  const stressBaseMonths =
    input.type === 'mixed' ? Math.max(12, totalMonths - mixedFixedMonths) : totalMonths;
  const baseComparePayment =
    input.type === 'mixed' && variablePhaseMonthlyPayment !== null
      ? variablePhaseMonthlyPayment
      : initialMonthlyPayment;

  const deltas = [-1, 1, 2];
  const stressScenarios: StressScenario[] = deltas.map((delta) => {
    const newEur = Math.max(0, input.euriborPct + delta);
    const newTin = newEur + input.spreadPct;
    const newPay = calculateMonthlyPayment(stressBaseBalance, newTin, stressBaseMonths);
    return {
      label: delta > 0 ? `Si el Euríbor sube +${delta}%` : `Si el Euríbor baja ${delta}%`,
      euriborDelta: delta,
      newEuriborPct: newEur,
      newMonthlyPayment: newPay,
      monthlyDiff: newPay - baseComparePayment,
    };
  });

  // Simulación educativa de amortización anticipada de 10.000 € al inicio del año 2 (o 5% del préstamo)
  const extraAmount = Math.min(Math.max(5000, Math.round(loanAmount * 0.05 / 1000) * 1000), loanAmount * 0.5);
  const earlyRepaymentExample = simulateEarlyRepayment(
    loanAmount,
    initialTinPct,
    totalMonths,
    extraAmount
  );

  return {
    loanAmount,
    ltvPct,
    downPayment,
    taxesAmount,
    otherBuyingCosts,
    totalBuyingExpenses,
    totalInitialCashNeeded,
    savingsShortfall,
    openingFeeAmount,
    effectiveMixedFixedYears,
    initialMonthlyPayment,
    variablePhaseMonthlyPayment,
    initialTinPct,
    variableTinPct: input.type === 'fixed' ? null : variableTin,
    estimatedTaePct,
    totalInterest: cumulativeInterest,
    totalLinkedCosts,
    totalPaidToBank,
    totalCostOfPurchase,
    effortRatioPct,
    yearlySchedule,
    stressScenarios,
    earlyRepaymentExample,
  };
}

export function simulateEarlyRepayment(
  loanAmount: number,
  annualTinPct: number,
  totalMonths: number,
  extraAmount: number,
  atYear = 1
): EarlyRepaymentPreview {
  if (loanAmount <= 0 || extraAmount <= 0 || extraAmount >= loanAmount || totalMonths <= 12) {
    return {
      extraAmount: 0,
      atYear,
      remainingBalanceAtYear: loanAmount,
      reduceQuotaNewPayment: 0,
      reduceQuotaMonthlySavings: 0,
      reduceQuotaInterestSaved: 0,
      reduceTermMonthsSaved: 0,
      reduceTermInterestSaved: 0,
    };
  }

  const origPayment = calculateMonthlyPayment(loanAmount, annualTinPct, totalMonths);
  const origTotalInterest = origPayment * totalMonths - loanAmount;

  const reducedPrincipal = loanAmount - extraAmount;

  // Opción A: Reducir cuota (mismo plazo)
  const newPayment = calculateMonthlyPayment(reducedPrincipal, annualTinPct, totalMonths);
  const reduceQuotaInterest = newPayment * totalMonths - reducedPrincipal;
  const reduceQuotaInterestSaved = Math.max(0, origTotalInterest - reduceQuotaInterest);

  // Opción B: Reducir plazo (manteniendo cuota original)
  const monthlyRate = annualTinPct / 100 / 12;
  let bal = reducedPrincipal;
  let monthsUsed = 0;
  let interestUsed = 0;
  while (bal > 0.01 && monthsUsed < totalMonths) {
    const intM = bal * monthlyRate;
    const prinM = Math.min(bal, origPayment - intM);
    if (prinM <= 0) break;
    bal -= prinM;
    interestUsed += intM;
    monthsUsed++;
  }

  return {
    extraAmount,
    atYear,
    remainingBalanceAtYear: loanAmount,
    reduceQuotaNewPayment: newPayment,
    reduceQuotaMonthlySavings: Math.max(0, origPayment - newPayment),
    reduceQuotaInterestSaved,
    reduceTermMonthsSaved: Math.max(0, totalMonths - monthsUsed),
    reduceTermInterestSaved: Math.max(0, origTotalInterest - interestUsed),
  };
}

/**
 * Simula una amortización anticipada puntual de `extraAmount` al inicio del año `atYear`
 * usando el saldo pendiente real y el tipo de interés vigente en ese tramo.
 */
export function simulateEarlyRepaymentAtYear(
  result: MortgageResult,
  extraAmount: number,
  atYear: number
): EarlyRepaymentPreview {
  const totalYears = result.yearlySchedule.length;
  if (totalYears < 2 || result.loanAmount <= 0 || extraAmount <= 0) {
    return simulateEarlyRepayment(0, 0, 0, 0, 1);
  }

  const safeYear = Math.max(1, Math.min(totalYears, Math.round(atYear)));
  // Saldo al inicio del año elegido (= saldo al final del año anterior, o loanAmount si año 1)
  const remainingBalance =
    safeYear === 1
      ? result.loanAmount
      : (result.yearlySchedule[safeYear - 2]?.endingBalance ?? result.loanAmount);

  const remainingMonths = (totalYears - safeYear + 1) * 12;
  const appliedTin =
    result.yearlySchedule[safeYear - 1]?.tinAppliedPct ?? result.initialTinPct;

  const clampedExtra = Math.min(extraAmount, Math.max(0, remainingBalance - 100));
  if (clampedExtra <= 0 || remainingMonths <= 12) {
    return {
      extraAmount: 0,
      atYear: safeYear,
      remainingBalanceAtYear: remainingBalance,
      reduceQuotaNewPayment: 0,
      reduceQuotaMonthlySavings: 0,
      reduceQuotaInterestSaved: 0,
      reduceTermMonthsSaved: 0,
      reduceTermInterestSaved: 0,
    };
  }

  return simulateEarlyRepayment(
    remainingBalance,
    appliedTin,
    remainingMonths,
    clampedExtra,
    safeYear
  );
}
