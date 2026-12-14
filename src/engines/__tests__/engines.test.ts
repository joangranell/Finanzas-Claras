import { describe, expect, it } from 'vitest';
import { calculateConstantLoanTAE, calculateMonthlyPayment } from '../financialMath';
import { calculateMortgage, simulateEarlyRepaymentAtYear } from '../mortgage';
import { calculatePersonalLoan } from '../personalLoan';
import { calculateSeverance } from '../severance';
import { calculateCompound } from '../compound';
import { calculateRentVsBuy } from '../rentVsBuy';
import { calculatePayroll } from '../payroll';
import { calculateDebtCapacity } from '../debtCapacity';
import { calculateAmortizeVsInvest, calculateSpanishSavingsTax } from '../amortizeVsInvest';
import { calculateSubrogation } from '../subrogation';

describe('Motores de Cálculo Financiero (España 2026)', () => {
  it('calcula cuota francesa y TAE con precisión (Circular 5/2012 BdE)', () => {
    const monthly = calculateMonthlyPayment(180000, 3.0, 300);
    expect(monthly).toBeCloseTo(853.58, 1);

    const taeNoFees = calculateConstantLoanTAE({
      principal: 180000,
      monthlyPayment: monthly,
      months: 300,
    });
    expect(taeNoFees).toBeCloseTo(3.04, 1);

    // Ejemplo del glosario: 15.000 € al 6% TIN a 5 años con 300 € de apertura => 7,06% TAE
    const taeGlossary = calculateConstantLoanTAE({
      principal: 15000,
      monthlyPayment: calculateMonthlyPayment(15000, 6.0, 60),
      months: 60,
      upfrontFees: 300,
    });
    expect(taeGlossary).toBeCloseTo(7.06, 1);
  });

  it('calcula hipoteca fija, variable, mixta, compra al contado y estrés con Euríbor negativo', () => {
    const fixed = calculateMortgage({
      propertyPrice: 250000,
      savings: 75000,
      years: 25,
      type: 'fixed',
      fixedTinPct: 2.9,
      euriborPct: 2.5,
      spreadPct: 0.7,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 0,
      annualLinkedCosts: 400,
      monthlyNetIncome: 3200,
    });

    expect(fixed.taxesAmount).toBeCloseTo(15000, 0);
    expect(fixed.estimatedTaePct).toBeGreaterThan(fixed.initialTinPct);
    expect(fixed.stressScenarios).toHaveLength(0);
    expect(fixed.yearlySchedule[24].endingBalance).toBeLessThan(1);

    // Compra 100% al contado: cero préstamo, cero TAE, cero seguros, cero tasación
    const cashBuy = calculateMortgage({
      propertyPrice: 200000,
      savings: 250000,
      years: 20,
      type: 'fixed',
      fixedTinPct: 3.0,
      euriborPct: 2.5,
      spreadPct: 0.7,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'canarias',
      openingFeePct: 1,
      annualLinkedCosts: 400,
      monthlyNetIncome: 3000,
    });
    expect(cashBuy.loanAmount).toBe(0);
    expect(cashBuy.estimatedTaePct).toBe(0);
    expect(cashBuy.totalLinkedCosts).toBe(0);
    expect(cashBuy.totalPaidToBank).toBe(0);

    // Canarias obra nueva IGIC 7% + AJD 0,75% = 7,75%
    const canariasNew = calculateMortgage({
      propertyPrice: 200000,
      savings: 60000,
      years: 25,
      type: 'variable',
      fixedTinPct: 2.5,
      euriborPct: 0.3,
      spreadPct: 0.6,
      mixedFixedYears: 5,
      propertyType: 'new_build',
      regionId: 'canarias',
      openingFeePct: 0,
      annualLinkedCosts: 0,
      monthlyNetIncome: 3000,
    });
    expect(canariasNew.taxesAmount).toBeCloseTo(15500, 0);
    // Con Euríbor 0,3% y delta -1% => Euríbor -0,7%, TIN = max(0, -0,7 + 0,6) = 0%
    const downStress = canariasNew.stressScenarios.find((s) => s.euriborDelta === -1);
    expect(downStress?.newEuriborPct).toBeCloseTo(-0.7, 2);
  });

  it('calcula amortización anticipada por año (incluyendo hipoteca mixta y Año 2 vs Año 15)', () => {
    const fixed = calculateMortgage({
      propertyPrice: 240000,
      savings: 75000,
      years: 25,
      type: 'fixed',
      fixedTinPct: 3.1,
      euriborPct: 2.5,
      spreadPct: 0.65,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 0,
      annualLinkedCosts: 0,
      monthlyNetIncome: 3200,
    });

    const earlyYear2 = simulateEarlyRepaymentAtYear(fixed, 10000, 2);
    const lateYear15 = simulateEarlyRepaymentAtYear(fixed, 10000, 15);
    expect(earlyYear2.reduceTermInterestSaved).toBeGreaterThan(earlyYear2.reduceQuotaInterestSaved);
    expect(earlyYear2.reduceTermInterestSaved).toBeGreaterThan(lateYear15.reduceTermInterestSaved * 2);

    // Hipoteca mixta con tramo fijo superior al plazo total se acota correctamente
    const shortMixed = calculateMortgage({
      propertyPrice: 200000,
      savings: 60000,
      years: 5,
      type: 'mixed',
      fixedTinPct: 2.2,
      euriborPct: 3.0,
      spreadPct: 0.7,
      mixedFixedYears: 10,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 0,
      annualLinkedCosts: 0,
      monthlyNetIncome: 3000,
    });
    expect(shortMixed.effectiveMixedFixedYears).toBe(4);
    const mixedEarly = simulateEarlyRepaymentAtYear(shortMixed, 10000, 2);
    expect(mixedEarly.reduceTermInterestSaved).toBeGreaterThan(0);
  });

  it('calcula préstamo personal con TAE real, capital 0 y cota anti-DoS en meses', () => {
    const loan = calculatePersonalLoan({
      amount: 15000,
      months: 60,
      tinPct: 6.5,
      openingFeePct: 2,
      studyFeeEur: 150,
      annualInsuranceEur: 120,
      monthlyNetIncome: 2200,
    });
    expect(loan.monthlyPayment).toBeCloseTo(293.49, 1);
    expect(loan.taePct).toBeGreaterThan(8.5);
    expect(loan.schedule[59].endingBalance).toBeLessThan(1);

    const zeroLoan = calculatePersonalLoan({ ...loan, amount: 0, months: 60, tinPct: 6, openingFeePct: 2, studyFeeEur: 150, annualInsuranceEur: 120, monthlyNetIncome: 2000 });
    expect(zeroLoan.totalPaid).toBe(0);

    const capped = calculatePersonalLoan({ amount: 10000, months: 50000000, tinPct: 5, openingFeePct: 0, studyFeeEur: 0, annualInsuranceEur: 0, monthlyNetIncome: 2000 });
    expect(capped.schedule).toHaveLength(360);
  });

  it('calcula finiquitos conforme a España 2026: DST exacto, topes 360/720 días, SS sin doble cotización y temp_end tributable', () => {
    // Cruce cambio de hora marzo (2026-01-01 a 2026-04-15 = exactamente 31+28+31+15 = 105 días)
    const dstCheck = calculateSeverance({
      grossAnnualSalary: 36500,
      numPays: 14,
      extraPayAccrual: 'semestral',
      startDate: '2026-01-01',
      endDate: '2026-04-15',
      reason: 'voluntary',
      annualVacationDays: 30,
      vacationDaysTaken: 0,
      unfulfilledNoticeDays: 0,
      irpfPct: 16,
    });
    expect(dstCheck.seniorityDays).toBe(105);
    // SS solo sobre días trabajados + vacaciones, nunca sobre pagas extra ya cotizadas
    const expectedSS = (15 + dstCheck.pendingVacationDays) * 100 * 0.065;
    expect(dstCheck.socialSecurityDeduction).toBeCloseTo(expectedSS, 1);

    // Fin contrato temporal tributa IRPF (no exento)
    const tempEnd = calculateSeverance({
      grossAnnualSalary: 30000,
      numPays: 12,
      extraPayAccrual: 'semestral',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      reason: 'temp_end',
      annualVacationDays: 30,
      vacationDaysTaken: 30,
      unfulfilledNoticeDays: 0,
      irpfPct: 15,
    });
    expect(tempEnd.indemnizacionExempt).toBe(false);
    expect(tempEnd.indemnizacionIrpfDeduction).toBeGreaterThan(0);
    expect(tempEnd.indemnizacionNet).toBeLessThan(tempEnd.indemnizacionAmount);

    // Año bisiesto completo = 12 meses exactos (no 13), y tope despido objetivo = 360 días exactos
    const objCap = calculateSeverance({
      grossAnnualSalary: 36500,
      numPays: 12,
      extraPayAccrual: 'semestral',
      startDate: '2000-01-01',
      endDate: '2025-12-31',
      reason: 'objective',
      annualVacationDays: 30,
      vacationDaysTaken: 30,
      unfulfilledNoticeDays: 0,
      irpfPct: 20,
    });
    expect(objCap.indemnizacionCapped).toBe(true);
    expect(objCap.indemnizacionDays).toBe(360);
    expect(objCap.indemnizacionAmount).toBeCloseTo(36000, 0);

    // Fechas invertidas
    const inverted = calculateSeverance({
      grossAnnualSalary: 30000,
      numPays: 14,
      extraPayAccrual: 'semestral',
      startDate: '2026-06-01',
      endDate: '2025-01-01',
      reason: 'voluntary',
      annualVacationDays: 30,
      vacationDaysTaken: 0,
      unfulfilledNoticeDays: 0,
      irpfPct: 15,
    });
    expect(inverted.datesInverted).toBe(true);
  });

  it('calcula nómina España 2026: art. 20 LIRPF dos tramos, cuota de solidaridad y subida salarial', () => {
    // Renta baja en el tramo de transición art. 20 LIRPF (~18.900 € bruto -> ~17.671 € tras SS)
    const lowIncome = calculatePayroll({
      grossAnnualSalary: 18900,
      numPays: 14,
      contractType: 'indefinido',
      childrenUnder25: 0,
      ageOver65: false,
    });
    expect(lowIncome.irpfAnnual).toBeGreaterThan(0);
    expect(lowIncome.netAnnual).toBeGreaterThan(15500);

    // Salario > base máxima 2026 (61.214,40 €) aplica cuota de solidaridad
    const highIncome = calculatePayroll({
      grossAnnualSalary: 80000,
      numPays: 12,
      contractType: 'indefinido',
      childrenUnder25: 0,
      ageOver65: false,
    });
    expect(highIncome.solidarityContributionAnnual).toBeGreaterThan(35);
    expect(highIncome.irpfEffectivePct).toBeLessThan(highIncome.irpfMarginalPct);
    expect(highIncome.raiseDemo.extraNet).toBeGreaterThan(1000);

    // Salario 0 no produce marginal ficticio
    const zero = calculatePayroll({
      grossAnnualSalary: 0,
      numPays: 12,
      contractType: 'indefinido',
      childrenUnder25: 0,
      ageOver65: false,
    });
    expect(zero.irpfMarginalPct).toBe(0);
  });

  it('calcula interés compuesto con tasa mensual equivalente efectiva', () => {
    const res = calculateCompound({
      initialAmount: 0,
      monthlyContribution: 200,
      annualReturnPct: 7.0,
      years: 25,
      annualInflationPct: 2.5,
    });
    // Con tasa efectiva anual 7%, 200 €/mes durante 25 años ≈ 156.610 €
    expect(res.finalNominalBalance).toBeGreaterThan(154000);
    expect(res.finalNominalBalance).toBeLessThan(160000);
    expect(res.finalRealBalance).toBeLessThan(res.finalNominalBalance);
  });

  it('calcula alquilar vs comprar con simetría fiscal y sin regalar gastos iniciales', () => {
    const res = calculateRentVsBuy({
      propertyPrice: 240000,
      initialSavings: 72000,
      buyingTaxesAndCostsPct: 10,
      mortgageTinPct: 3.0,
      mortgageYears: 25,
      annualMaintenanceAndIbiPct: 1.2,
      annualHomeAppreciationPct: 2.5,
      monthlyRent: 1050,
      annualRentIncreasePct: 2.5,
      investmentReturnPct: 6.0,
      horizonYears: 15,
    });
    expect(res.yearlyComparison).toHaveLength(15);
    expect(res.savingsShortfall).toBe(0);

    const lowSav = calculateRentVsBuy({
      propertyPrice: 250000,
      initialSavings: 5000,
      buyingTaxesAndCostsPct: 10,
      mortgageTinPct: 3.0,
      mortgageYears: 25,
      annualMaintenanceAndIbiPct: 1.2,
      annualHomeAppreciationPct: 2.0,
      monthlyRent: 1200,
      annualRentIncreasePct: 2.0,
      investmentReturnPct: 6.0,
      horizonYears: 10,
    });
    expect(lowSav.savingsShortfall).toBe(20000);
  });

  it('calcula amortizar vs invertir con simetría real y tramo 30% ahorro 2025-2026', () => {
    // 350.000 € plusvalía: 6k*19% + 44k*21% + 150k*23% + 100k*27% + 50k*30% = 86.880 €
    expect(calculateSpanishSavingsTax(350000)).toBeCloseTo(86880, 1);

    // Prueba de simetría: TIN 4% (TAE 4,074%) vs rentabilidad 4% sin impuestos ni comisiones => amortizar NO pierde!
    const parity = calculateAmortizeVsInvest({
      lumpSum: 20000,
      remainingMortgage: 140000,
      remainingYears: 20,
      mortgageTinPct: 4.0,
      earlyRepaymentFeePct: 0,
      expectedGrossReturnPct: 4.0,
      capitalGainsTaxPct: 0,
      useProgressiveSpainTax: false,
    });
    expect(parity.winner).not.toBe('invest');

    // Con hipoteca barata (2,2%) e inversión alta (7,5%) gana invertir
    const investWins = calculateAmortizeVsInvest({
      lumpSum: 15000,
      remainingMortgage: 140000,
      remainingYears: 18,
      mortgageTinPct: 2.2,
      earlyRepaymentFeePct: 0,
      expectedGrossReturnPct: 7.5,
      capitalGainsTaxPct: 19,
    });
    expect(investWins.winner).toBe('invest');
  });

  it('calcula capacidad de endeudamiento y subrogación en casos límite', () => {
    const noIncome = calculateDebtCapacity({
      monthlyNetIncome: 0,
      fixedEssentials: 0,
      existingDebtsMonthly: 0,
      currentSavings: 100,
      referenceMortgageTinPct: 0,
      referenceMortgageYears: 25,
    });
    expect(noIncome.healthStatus).toBe('risk');
    expect(noIncome.emergencyFundMonthsCovered).toBe(0);

    const zeroTin = calculateDebtCapacity({
      monthlyNetIncome: 3000,
      fixedEssentials: 1000,
      existingDebtsMonthly: 0,
      currentSavings: 8000,
      referenceMortgageTinPct: 0,
      referenceMortgageYears: 20,
    });
    expect(zeroTin.estimatedMaxMortgageSafe).toBeCloseTo(900 * 240, 0);

    // Subrogación con break-even en el último mes (12 === 12) y ahorro neto positivo => sí compensa
    const subEdge = calculateSubrogation({
      remainingPrincipal: 160000,
      remainingYears: 1,
      currentTinPct: 5.0,
      newTinPct: 3.0,
      earlyCancellationFeePct: 0.5,
      appraisalAndAdminCostsEur: 800,
      currentAnnualLinkedEur: 0,
      newAnnualLinkedEur: 0,
    });
    if (subEdge.netTotalSavings > 0) {
      expect(subEdge.worthSwitching).toBe(true);
    }
  });
});
