import { calculateConstantLoanTAE, calculateMonthlyPayment } from './financialMath';

export interface PersonalLoanInput {
  amount: number;
  months: number;
  tinPct: number;
  openingFeePct: number;
  studyFeeEur: number;
  annualInsuranceEur: number;
  monthlyNetIncome: number;
}

export interface LoanMonthRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  endingBalance: number;
}

export interface PersonalLoanResult {
  monthlyPayment: number;
  taePct: number;
  tinPct: number;
  openingFeeEur: number;
  totalFeesAndInsurance: number;
  totalInterest: number;
  totalPaid: number;
  surchargeEur: number;
  surchargePct: number;
  effortRatioPct: number;
  shorterTermComparison: {
    shorterMonths: number;
    newMonthlyPayment: number;
    interestSaved: number;
  } | null;
  schedule: LoanMonthRow[];
}

export function calculatePersonalLoan(input: PersonalLoanInput): PersonalLoanResult {
  const amount = Math.max(0, input.amount);
  const months = Math.min(360, Math.max(1, Math.round(input.months)));
  const tinPct = Math.max(0, input.tinPct);

  if (amount <= 0) {
    return {
      monthlyPayment: 0,
      taePct: 0,
      tinPct,
      openingFeeEur: 0,
      totalFeesAndInsurance: 0,
      totalInterest: 0,
      totalPaid: 0,
      surchargeEur: 0,
      surchargePct: 0,
      effortRatioPct: 0,
      shorterTermComparison: null,
      schedule: [],
    };
  }

  const monthlyPayment = calculateMonthlyPayment(amount, tinPct, months);
  const openingFeeEur = amount * (Math.max(0, input.openingFeePct) / 100);
  const studyFeeEur = Math.max(0, input.studyFeeEur);
  const totalInsuranceEur = Math.max(0, input.annualInsuranceEur) * (months / 12);

  const schedule: LoanMonthRow[] = [];
  let balance = amount;
  let totalInterest = 0;
  const monthlyRate = tinPct / 100 / 12;

  for (let m = 1; m <= months; m++) {
    const interest = balance * monthlyRate;
    const principal = Math.min(balance, monthlyPayment - interest);
    balance = Math.max(0, balance - principal);
    totalInterest += interest;

    schedule.push({
      month: m,
      payment: principal + interest,
      principal,
      interest,
      endingBalance: balance,
    });
  }

  const upfrontFees = openingFeeEur + studyFeeEur;
  const taePct = calculateConstantLoanTAE({
    principal: amount,
    monthlyPayment,
    months,
    upfrontFees,
    annualRecurringCosts: Math.max(0, input.annualInsuranceEur),
  });

  const totalFeesAndInsurance = upfrontFees + totalInsuranceEur;
  const surchargeEur = totalInterest + totalFeesAndInsurance;
  const totalPaid = amount + surchargeEur;
  const surchargePct = (surchargeEur / amount) * 100;
  const effortRatioPct =
    input.monthlyNetIncome > 0 ? (monthlyPayment / input.monthlyNetIncome) * 100 : 0;

  let shorterTermComparison: PersonalLoanResult['shorterTermComparison'] = null;
  if (months >= 36) {
    const shorterMonths = months - 12;
    const newPay = calculateMonthlyPayment(amount, tinPct, shorterMonths);
    const newInterest = newPay * shorterMonths - amount;
    shorterTermComparison = {
      shorterMonths,
      newMonthlyPayment: newPay,
      interestSaved: Math.max(0, totalInterest - newInterest),
    };
  }

  return {
    monthlyPayment,
    taePct,
    tinPct,
    openingFeeEur,
    totalFeesAndInsurance,
    totalInterest,
    totalPaid,
    surchargeEur,
    surchargePct,
    effortRatioPct,
    shorterTermComparison,
    schedule,
  };
}
