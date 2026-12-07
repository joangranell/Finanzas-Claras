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

describe('Motores de Cálculo Financiero', () => {
  it('calcula cuota francesa y TAE con precisión', () => {
    const monthly = calculateMonthlyPayment(180000, 3.0, 300);
    expect(monthly).toBeCloseTo(853.58, 1);

    // Sin comisiones, la TAE de un TIN 3% mensual compuesto es (1 + 0.03/12)^12 - 1 = 3.0416%
    const taeNoFees = calculateConstantLoanTAE({
      principal: 180000,
      monthlyPayment: monthly,
      months: 300,
    });
    expect(taeNoFees).toBeCloseTo(3.04, 1);

    // Con comisión de apertura del 2% la TAE debe ser claramente superior al TIN
    const taeWithFee = calculateConstantLoanTAE({
      principal: 10000,
      monthlyPayment: calculateMonthlyPayment(10000, 0, 24),
      months: 24,
      upfrontFees: 500,
    });
    expect(taeWithFee).toBeGreaterThan(4.5);
  });

  it('calcula hipoteca fija, variable y mixta correctamente', () => {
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

    expect(fixed.taxesAmount).toBeCloseTo(15000, 0); // 6% ITP Madrid
    expect(fixed.loanAmount).toBeGreaterThan(190000);
    expect(fixed.estimatedTaePct).toBeGreaterThan(fixed.initialTinPct);
    expect(fixed.yearlySchedule).toHaveLength(25);
    expect(fixed.yearlySchedule[24].endingBalance).toBeLessThan(1);

    const mixed = calculateMortgage({
      propertyPrice: 250000,
      savings: 75000,
      years: 25,
      type: 'mixed',
      fixedTinPct: 2.2,
      euriborPct: 2.8,
      spreadPct: 0.7,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 0,
      annualLinkedCosts: 0,
      monthlyNetIncome: 3200,
    });

    expect(mixed.variablePhaseMonthlyPayment).not.toBeNull();
    expect(mixed.variablePhaseMonthlyPayment!).toBeGreaterThan(mixed.initialMonthlyPayment);
  });

  it('calcula préstamo personal con TAE real incluyendo comisiones', () => {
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
    expect(loan.taePct).toBeGreaterThan(8.5); // TAE > TIN por comisiones + seguro
    expect(loan.schedule).toHaveLength(60);
    expect(loan.schedule[59].endingBalance).toBeLessThan(1);
  });

  it('calcula finiquito e indemnización diferenciando baja voluntaria y despido improcedente', () => {
    const base = {
      grossAnnualSalary: 30000,
      numPays: 14 as const,
      extraPayAccrual: 'semestral' as const,
      startDate: '2022-01-01',
      endDate: '2026-04-15',
      annualVacationDays: 30,
      vacationDaysTaken: 5,
      unfulfilledNoticeDays: 0,
      irpfPct: 16,
    };

    const voluntary = calculateSeverance({ ...base, reason: 'voluntary' });
    expect(voluntary.indemnizacionAmount).toBe(0);
    expect(voluntary.finiquitoGross).toBeGreaterThan(1500);
    expect(voluntary.finiquitoNetEstimated).toBeLessThan(voluntary.finiquitoGross);

    const unfair = calculateSeverance({ ...base, reason: 'unfair' });
    expect(unfair.indemnizacionAmount).toBeGreaterThan(10000);
    expect(unfair.totalNetEstimated).toBeGreaterThan(voluntary.totalNetEstimated + 10000);
  });

  it('calcula interés compuesto, inflación y regla del 72', () => {
    const res = calculateCompound({
      initialAmount: 5000,
      monthlyContribution: 250,
      annualReturnPct: 7.2,
      years: 20,
      annualInflationPct: 2.5,
    });

    expect(res.ruleOf72Years).toBeCloseTo(10, 1);
    expect(res.finalNominalBalance).toBeGreaterThan(res.totalContributed * 2);
    expect(res.finalRealBalance).toBeLessThan(res.finalNominalBalance);
  });

  it('calcula alquilar vs comprar con horizonte multi-año', () => {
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
    expect(res.buyNetWorthAtHorizon).toBeGreaterThan(0);
    expect(res.rentNetWorthAtHorizon).toBeGreaterThan(0);
  });

  it('calcula nómina España demostrando que subir de tramo IRPF siempre aumenta el neto', () => {
    const payroll = calculatePayroll({
      grossAnnualSalary: 35000,
      numPays: 14,
      contractType: 'indefinido',
      childrenUnder25: 0,
      ageOver65: false,
    });

    expect(payroll.netAnnual).toBeGreaterThan(24000);
    expect(payroll.netAnnual).toBeLessThan(30000);
    expect(payroll.irpfEffectivePct).toBeLessThan(payroll.irpfMarginalPct);
    expect(payroll.raiseDemo.extraNet).toBeGreaterThan(1000);
  });

  it('calcula capacidad de endeudamiento 50/30/20', () => {
    const cap = calculateDebtCapacity({
      monthlyNetIncome: 3000,
      fixedEssentials: 1100,
      existingDebtsMonthly: 200,
      currentSavings: 8000,
      referenceMortgageTinPct: 3.0,
      referenceMortgageYears: 25,
    });

    expect(cap.rule50Needs).toBe(1500);
    expect(cap.availableNewQuotaSafe).toBe(700); // 30% de 3000 = 900 - 200
    expect(cap.estimatedMaxMortgageSafe).toBeGreaterThan(140000);
  });

  it('calcula amortizar hipoteca vs invertir', () => {
    const res = calculateAmortizeVsInvest({
      lumpSum: 15000,
      remainingMortgage: 140000,
      remainingYears: 18,
      mortgageTinPct: 2.5,
      earlyRepaymentFeePct: 0,
      expectedGrossReturnPct: 7.0,
      capitalGainsTaxPct: 19,
    });

    expect(res.amortizeReduceTerm.netBenefit).toBeGreaterThan(res.amortizeReduceQuota.netBenefit);
    expect(res.winner).toBe('invest');
  });

  it('calcula punto de equilibrio en subrogación de hipoteca', () => {
    const res = calculateSubrogation({
      remainingPrincipal: 160000,
      remainingYears: 20,
      currentTinPct: 4.1,
      newTinPct: 2.7,
      earlyCancellationFeePct: 0.25,
      appraisalAndAdminCostsEur: 500,
      currentAnnualLinkedEur: 500,
      newAnnualLinkedEur: 500,
    });

    expect(res.worthSwitching).toBe(true);
    expect(res.breakEvenMonths).not.toBeNull();
    expect(res.breakEvenMonths!).toBeLessThan(12);
    expect(res.netTotalSavings).toBeGreaterThan(20000);
  });

  it('maneja casos límite: hipoteca con 100% ahorro y mixta con tramo fijo superior al plazo', () => {
    const noLoan = calculateMortgage({
      propertyPrice: 200000,
      savings: 250000,
      years: 20,
      type: 'fixed',
      fixedTinPct: 3.0,
      euriborPct: 2.5,
      spreadPct: 0.7,
      mixedFixedYears: 5,
      propertyType: 'second_hand',
      regionId: 'madrid',
      openingFeePct: 1,
      annualLinkedCosts: 400,
      monthlyNetIncome: 3000,
    });
    expect(noLoan.loanAmount).toBe(0);
    expect(noLoan.estimatedTaePct).toBe(0);

    const shortMixed = calculateMortgage({
      propertyPrice: 200000,
      savings: 60000,
      years: 5,
      type: 'mixed',
      fixedTinPct: 2.5,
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
  });

  it('maneja casos límite en finiquitos: fechas invertidas y despido improcedente pre-2012 sin doble conteo', () => {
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

    const pre2012 = calculateSeverance({
      grossAnnualSalary: 36500,
      numPays: 12,
      extraPayAccrual: 'semestral',
      startDate: '2010-02-12',
      endDate: '2012-02-12',
      reason: 'unfair',
      annualVacationDays: 30,
      vacationDaysTaken: 0,
      unfulfilledNoticeDays: 0,
      irpfPct: 18,
    });
    expect(pre2012.datesInverted).toBe(false);
    expect(pre2012.indemnizacionAmount).toBeGreaterThan(8000);
  });

  it('maneja casos límite en alquilar vs comprar e impuesto del ahorro progresivo España', () => {
    const lowSavings = calculateRentVsBuy({
      propertyPrice: 250000,
      initialSavings: 5000, // Menor que los impuestos de compra (25.000 €)
      buyingTaxesAndCostsPct: 10,
      mortgageTinPct: 3.0,
      mortgageYears: 25,
      annualMaintenanceAndIbiPct: 1.2,
      annualHomeAppreciationPct: 2.0,
      monthlyRent: 2200, // Alquiler mucho más caro que hipoteca
      annualRentIncreasePct: 3.0,
      investmentReturnPct: 6.0,
      horizonYears: 10,
    });
    expect(lowSavings.rentNetWorthAtHorizon).toBe(0);
    expect(lowSavings.winner).toBe('buy');

    // 10.000 € de plusvalía: 6.000 * 19% (1.140) + 4.000 * 21% (840) = 1.980 €
    expect(calculateSpanishSavingsTax(10000)).toBeCloseTo(1980, 2);
  });

  it('demuestra en amortización anticipada por año que amortizar pronto ahorra más que tarde', () => {
    const mortgage = calculateMortgage({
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

    const earlyYear2 = simulateEarlyRepaymentAtYear(mortgage, 10000, 2);
    const lateYear15 = simulateEarlyRepaymentAtYear(mortgage, 10000, 15);

    expect(earlyYear2.reduceTermInterestSaved).toBeGreaterThan(earlyYear2.reduceQuotaInterestSaved);
    expect(earlyYear2.reduceTermInterestSaved).toBeGreaterThan(lateYear15.reduceTermInterestSaved * 2);
    expect(earlyYear2.reduceTermMonthsSaved).toBeGreaterThan(lateYear15.reduceTermMonthsSaved);
  });
});
