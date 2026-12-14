import { calculateEffectiveTAE, calculateMonthlyPayment } from './financialMath';

export type MortgageType = 'fixed' | 'variable' | 'mixed';
export type PropertyType = 'second_hand' | 'new_build';

export interface AutonomousCommunityTax {
  id: string;
  name: string;
  itpPct: number; // Segunda mano (tipo general vivienda orientativo 2025-2026)
  ajdPct: number; // Obra nueva (AJD general orientativo)
  newBuildIndirectTaxPct?: number; // 10% IVA península, 7% IGIC Canarias, 4% IPSI Ceuta/Melilla
}

export const SPAIN_REGIONS: AutonomousCommunityTax[] = [
  { id: 'madrid', name: 'Comunidad de Madrid', itpPct: 6.0, ajdPct: 0.75 },
  { id: 'cataluna', name: 'Cataluña', itpPct: 10.0, ajdPct: 1.5 },
  { id: 'andalucia', name: 'Andalucía', itpPct: 7.0, ajdPct: 1.2 },
  { id: 'valencia', name: 'Comunitat Valenciana', itpPct: 9.0, ajdPct: 1.4 },
  { id: 'galicia', name: 'Galicia', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'pais_vasco', name: 'País Vasco', itpPct: 4.0, ajdPct: 0.5 },
  { id: 'canarias', name: 'Canarias (IGIC 7%)', itpPct: 6.5, ajdPct: 0.75, newBuildIndirectTaxPct: 7.0 },
  { id: 'aragon', name: 'Aragón', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'castilla_leon', name: 'Castilla y León', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'castilla_mancha', name: 'Castilla-La Mancha', itpPct: 9.0, ajdPct: 1.5 },
  { id: 'murcia', name: 'Región de Murcia', itpPct: 7.75, ajdPct: 1.5 },
  { id: 'asturias', name: 'Asturias', itpPct: 8.0, ajdPct: 1.2 },
  { id: 'baleares', name: 'Illes Balears', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'navarra', name: 'Navarra', itpPct: 6.0, ajdPct: 0.5 },
  { id: 'extremadura', name: 'Extremadura', itpPct: 8.0, ajdPct: 1.5 },
  { id: 'cantabria', name: 'Cantabria', itpPct: 9.0, ajdPct: 1.5 },
  { id: 'la_rioja', name: 'La Rioja', itpPct: 7.0, ajdPct: 1.0 },
  { id: 'ceuta', name: 'Ceuta (IPSI 4%)', itpPct: 3.0, ajdPct: 0.5, newBuildIndirectTaxPct: 4.0 },
  { id: 'melilla', name: 'Melilla (IPSI 4%)', itpPct: 3.0, ajdPct: 0.5, newBuildIndirectTaxPct: 4.0 },
];

export interface MortgageInput {
  propertyPrice: number;
  savings: number; // Ahorro total disponible del usuario (cubre entrada + gastos)
  years: number;
  type: MortgageType;
  fixedTinPct: number; // TIN para fija o tramo fijo de mixta
  euriborPct: number; // Euríbor actual estimado (puede ser negativo)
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
  otherBuyingCosts: number;
  totalBuyingExpenses: number;
  totalInitialCashNeeded: number;
  savingsShortfall: number;
  openingFeeAmount: number;
  effectiveMixedFixedYears: number;
  initialMonthlyPayment: number;
  variablePhaseMonthlyPayment: number | null;
  initialTinPct: number;
  variableTinPct: number | null;
  estimatedTaePct: number;
  totalInterest: number;
  totalLinkedCosts: number;
  totalPaidToBank: number;
  totalCostOfPurchase: number;
  effortRatioPct: number;
  yearlySchedule: MortgageYearRow[];
  stressScenarios: StressScenario[];
  earlyRepaymentExample: EarlyRepaymentPreview;
}

export function calculateMortgage(input: MortgageInput): MortgageResult {
  const region = SPAIN_REGIONS.find((r) => r.id === input.regionId) ?? SPAIN_REGIONS[0];
  const price = Math.max(0, input.propertyPrice);
  const savings = Math.max(0, input.savings);
  const years = Math.max(1, Math.min(40, Math.round(input.years)));
  const totalMonths = years * 12;

  // Impuestos orientativos de compraventa en España
  const indirectTaxPct = region.newBuildIndirectTaxPct ?? 10.0;
  const taxesAmount =
    input.propertyType === 'second_hand'
      ? price * (region.itpPct / 100)
      : price * ((indirectTaxPct + region.ajdPct) / 100);

  // Notaría + Registro + Gestoría (~0,8% acotado entre 1.500 € y 3.500 €)
  const notaryAndRegistry = price > 0 ? Math.min(3500, Math.max(1500, price * 0.008)) : 0;

  // Comprobar si necesita financiación antes de añadir tasación bancaria (400 €)
  const cashBeforeAppraisal = Math.max(0, savings - (taxesAmount + notaryAndRegistry));
  const needsLoan = cashBeforeAppraisal < price && price > 0;
  const appraisal = needsLoan ? 400 : 0;

  const otherBuyingCosts = notaryAndRegistry + appraisal;
  const totalBuyingExpenses = taxesAmount + otherBuyingCosts;

  const usableForDownPayment = Math.max(0, savings - totalBuyingExpenses);
  const downPayment = Math.min(price, usableForDownPayment);
  const loanAmount = Math.max(0, price - downPayment);
  const ltvPct = price > 0 ? (loanAmount / price) * 100 : 0;

  const openingFeeAmount = loanAmount * (Math.max(0, input.openingFeePct) / 100);
  const totalUpfrontNeeded = totalBuyingExpenses + openingFeeAmount;
  const savingsShortfall = Math.max(0, totalUpfrontNeeded - savings);
  const totalInitialCashNeeded = price * 0.2 + totalUpfrontNeeded;

  // Suelo legal del 0% en el TIN resultante (LCCI art. 21.4), permitiendo Euríbor negativo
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

  const annualLinked = loanAmount > 0 ? Math.max(0, input.annualLinkedCosts) : 0;
  const monthlyLinked = annualLinked / 12;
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

  // Cálculo de TAE real incluyendo apertura, tasación y seguros vinculados (0 si no hay préstamo)
  const netLoanReceived = loanAmount - openingFeeAmount - appraisal;
  const estimatedTaePct =
    loanAmount <= 0 || netLoanReceived <= 0
      ? 0
      : calculateEffectiveTAE(netLoanReceived, monthlyCashflows);

  const totalLinkedCosts = loanAmount > 0 ? annualLinked * years : 0;
  const totalPaidToBank =
    loanAmount > 0 ? loanAmount + cumulativeInterest + openingFeeAmount + totalLinkedCosts : 0;
  const totalCostOfPurchase =
    price + totalBuyingExpenses + cumulativeInterest + openingFeeAmount + totalLinkedCosts;
  const effortRatioPct =
    input.monthlyNetIncome > 0 ? (initialMonthlyPayment / input.monthlyNetIncome) * 100 : 0;

  // Escenarios de estrés de Euríbor (solo para hipoteca variable o mixta con tramo variable)
  let stressScenarios: StressScenario[] = [];
  if (input.type !== 'fixed' && loanAmount > 0 && totalMonths > mixedFixedMonths) {
    const stressBaseBalance =
      input.type === 'mixed' && mixedFixedMonths > 0
        ? (yearlySchedule[Math.min(yearlySchedule.length - 1, effectiveMixedFixedYears - 1)]
            ?.endingBalance ?? loanAmount)
        : loanAmount;
    const stressBaseMonths =
      input.type === 'mixed' ? totalMonths - mixedFixedMonths : totalMonths;
    const baseComparePayment =
      input.type === 'mixed' && variablePhaseMonthlyPayment !== null
        ? variablePhaseMonthlyPayment
        : initialMonthlyPayment;

    const deltas = [-1, 1, 2];
    stressScenarios = deltas.map((delta) => {
      const newEur = input.euriborPct + delta;
      const newTin = Math.max(0, newEur + input.spreadPct);
      const newPay = calculateMonthlyPayment(stressBaseBalance, newTin, stressBaseMonths);
      return {
        label: delta > 0 ? `Si el Euríbor sube +${delta}%` : `Si el Euríbor baja ${delta}%`,
        euriborDelta: delta,
        newEuriborPct: newEur,
        newMonthlyPayment: newPay,
        monthlyDiff: newPay - baseComparePayment,
      };
    });
  }

  const partialResult: MortgageResult = {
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
    earlyRepaymentExample: {
      extraAmount: 0,
      atYear: 2,
      remainingBalanceAtYear: 0,
      reduceQuotaNewPayment: 0,
      reduceQuotaMonthlySavings: 0,
      reduceQuotaInterestSaved: 0,
      reduceTermMonthsSaved: 0,
      reduceTermInterestSaved: 0,
    },
  };

  // Ejemplo educativo al inicio del año 2 (5% del préstamo)
  const extraAmount = Math.min(
    Math.max(5000, Math.round((loanAmount * 0.05) / 1000) * 1000),
    loanAmount * 0.5
  );
  partialResult.earlyRepaymentExample = simulateEarlyRepaymentAtYear(
    partialResult,
    extraAmount,
    Math.min(2, years)
  );

  return partialResult;
}

/**
 * Simula una amortización anticipada puntual al inicio del año `atYear`
 * respetando mes a mes los cambios de TIN en hipotecas mixtas.
 */
export function simulateEarlyRepaymentAtYear(
  result: MortgageResult,
  extraAmount: number,
  atYear: number
): EarlyRepaymentPreview {
  const totalYears = result.yearlySchedule.length;
  if (totalYears < 1 || result.loanAmount <= 0 || extraAmount <= 0) {
    return {
      extraAmount: 0,
      atYear: 1,
      remainingBalanceAtYear: 0,
      reduceQuotaNewPayment: 0,
      reduceQuotaMonthlySavings: 0,
      reduceQuotaInterestSaved: 0,
      reduceTermMonthsSaved: 0,
      reduceTermInterestSaved: 0,
    };
  }

  const safeYear = Math.max(1, Math.min(totalYears, Math.round(atYear)));
  const remainingBalance =
    safeYear === 1
      ? result.loanAmount
      : (result.yearlySchedule[safeYear - 2]?.endingBalance ?? result.loanAmount);

  const remainingYears = totalYears - safeYear + 1;
  const remainingMonths = remainingYears * 12;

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

  // Mapa de TIN mes a mes a partir de safeYear (respeta salto fijo -> variable en mixta)
  const monthTins: number[] = [];
  for (let yIdx = safeYear - 1; yIdx < totalYears; yIdx++) {
    const tinY = result.yearlySchedule[yIdx]?.tinAppliedPct ?? result.initialTinPct;
    for (let m = 0; m < 12; m++) monthTins.push(tinY);
  }

  // Base sin amortización extra a partir de safeYear
  let origBalance = remainingBalance;
  let origRemainingInterest = 0;
  let origFirstPayment = 0;
  for (let i = 0; i < remainingMonths && origBalance > 0.01; i++) {
    const rem = remainingMonths - i;
    const tin = monthTins[i];
    const pay = calculateMonthlyPayment(origBalance, tin, rem);
    if (i === 0) origFirstPayment = pay;
    const intM = origBalance * (tin / 100 / 12);
    const prinM = Math.min(origBalance, pay - intM);
    origBalance = Math.max(0, origBalance - prinM);
    origRemainingInterest += intM;
  }

  const reducedPrincipal = remainingBalance - clampedExtra;

  // Opción A: Reducir cuota (mismo plazo restante, respetando cambios de TIN)
  let quotaBal = reducedPrincipal;
  let quotaInterest = 0;
  let newFirstPayment = 0;
  for (let i = 0; i < remainingMonths && quotaBal > 0.01; i++) {
    const rem = remainingMonths - i;
    const tin = monthTins[i];
    const pay = calculateMonthlyPayment(quotaBal, tin, rem);
    if (i === 0) newFirstPayment = pay;
    const intM = quotaBal * (tin / 100 / 12);
    const prinM = Math.min(quotaBal, pay - intM);
    quotaBal = Math.max(0, quotaBal - prinM);
    quotaInterest += intM;
  }

  // Opción B: Reducir plazo (manteniendo cuota equivalente del tramo vigente)
  let termBal = reducedPrincipal;
  let termInterest = 0;
  let monthsUsed = 0;
  let prevTin = monthTins[0];
  let targetPay = origFirstPayment;

  for (let i = 0; i < remainingMonths && termBal > 0.01; i++) {
    const tin = monthTins[i];
    if (tin !== prevTin) {
      // Si cambia el tipo (mixta), recalculamos cuota equivalente para el plazo reducido esperado
      const estRem = Math.max(1, remainingMonths - i);
      targetPay = Math.max(targetPay, calculateMonthlyPayment(termBal, tin, estRem));
      prevTin = tin;
    }
    const intM = termBal * (tin / 100 / 12);
    const prinM = Math.min(termBal, Math.max(0.01, targetPay - intM));
    termBal = Math.max(0, termBal - prinM);
    termInterest += intM;
    monthsUsed++;
  }

  return {
    extraAmount: clampedExtra,
    atYear: safeYear,
    remainingBalanceAtYear: remainingBalance,
    reduceQuotaNewPayment: newFirstPayment,
    reduceQuotaMonthlySavings: Math.max(0, origFirstPayment - newFirstPayment),
    reduceQuotaInterestSaved: Math.max(0, origRemainingInterest - quotaInterest),
    reduceTermMonthsSaved: Math.max(0, remainingMonths - monthsUsed),
    reduceTermInterestSaved: Math.max(0, origRemainingInterest - termInterest),
  };
}
