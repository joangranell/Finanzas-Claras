import { annualToEquivalentMonthlyRate, calculateMonthlyPayment } from './financialMath';
import { calculateSpanishSavingsTax } from './amortizeVsInvest';

export interface RentVsBuyInput {
  propertyPrice: number;
  initialSavings: number;
  buyingTaxesAndCostsPct: number; // ~10% en España
  mortgageTinPct: number;
  mortgageYears: number;
  annualMaintenanceAndIbiPct: number; // ~1,2% del valor vivienda (IBI, comunidad, reparaciones)
  annualHomeAppreciationPct: number; // Revalorización esperada vivienda
  monthlyRent: number;
  annualRentIncreasePct: number;
  investmentReturnPct: number; // Rentabilidad anual al invertir la diferencia
  horizonYears: number;
}

export interface RentVsBuyYearRow {
  year: number;
  buyNetWorth: number; // Valor vivienda (-3% venta) - hipoteca restante + cartera ahorro comprador (neto impuestos)
  rentNetWorth: number; // Cartera invertida si alquilas (neto de impuestos del ahorro España)
  buyCumulativeOutflow: number;
  rentCumulativeOutflow: number;
}

export interface RentVsBuyResult {
  monthlyMortgagePayment: number;
  savingsShortfall: number;
  buyNetWorthAtHorizon: number;
  rentNetWorthAtHorizon: number;
  winner: 'buy' | 'rent' | 'tie';
  netWorthAdvantage: number;
  breakEvenYear: number | null;
  yearlyComparison: RentVsBuyYearRow[];
}

export function calculateRentVsBuy(input: RentVsBuyInput): RentVsBuyResult {
  const price = Math.max(0, input.propertyPrice);
  const horizon = Math.max(1, Math.min(40, Math.round(input.horizonYears)));
  const buyingExpenses = price * (Math.max(0, input.buyingTaxesAndCostsPct) / 100);
  const initialSavings = Math.max(0, input.initialSavings);

  const downPayment = Math.max(0, Math.min(price, initialSavings - buyingExpenses));
  const savingsShortfall = Math.max(0, buyingExpenses - initialSavings);
  const loanAmount = Math.max(0, price - downPayment);
  const mortgageMonths = Math.max(12, Math.min(480, Math.round(input.mortgageYears) * 12));
  const monthlyMortgage = calculateMonthlyPayment(loanAmount, input.mortgageTinPct, mortgageMonths);
  const monthlyMortgageRate = Math.max(0, input.mortgageTinPct) / 100 / 12;

  const monthlyInvestRate = annualToEquivalentMonthlyRate(Math.max(0, input.investmentReturnPct));

  // El inquilino invierte el capital real disponible que el comprador entrega al inicio
  let rentPortfolio = Math.min(initialSavings, downPayment + buyingExpenses);
  let rentContrib = rentPortfolio;

  // Si comprar es más barato que alquilar en algún mes (p. ej. al subir alquiler o acabar hipoteca),
  // el comprador invierte esa diferencia en una cartera paralela para mantener simetría total
  let buySidePortfolio = 0;
  let buySideContrib = 0;

  let homeValue = price;
  let mortgageBalance = loanAmount;
  let currentRent = Math.max(0, input.monthlyRent);

  let buyCumulativeOutflow = downPayment + buyingExpenses;
  let rentCumulativeOutflow = 0;

  const yearlyComparison: RentVsBuyYearRow[] = [];
  let breakEvenYear: number | null = null;

  for (let y = 1; y <= horizon; y++) {
    const monthlyMaintenance =
      (homeValue * (Math.max(0, input.annualMaintenanceAndIbiPct) / 100)) / 12;

    for (let m = 1; m <= 12; m++) {
      const mGlobal = (y - 1) * 12 + m;
      let mortgageOutflow = 0;

      if (mGlobal <= mortgageMonths && mortgageBalance > 0.01) {
        const interest = mortgageBalance * monthlyMortgageRate;
        const principal = Math.min(mortgageBalance, monthlyMortgage - interest);
        mortgageBalance = Math.max(0, mortgageBalance - principal);
        mortgageOutflow = principal + interest;
      }

      const totalBuyMonthCost = mortgageOutflow + monthlyMaintenance;
      const totalRentMonthCost = currentRent;

      buyCumulativeOutflow += totalBuyMonthCost;
      rentCumulativeOutflow += totalRentMonthCost;

      rentPortfolio *= 1 + monthlyInvestRate;
      buySidePortfolio *= 1 + monthlyInvestRate;

      const monthlyDiff = totalBuyMonthCost - totalRentMonthCost;
      if (monthlyDiff > 0) {
        // Alquilar es más barato este mes: el inquilino invierte la diferencia
        rentPortfolio += monthlyDiff;
        rentContrib += monthlyDiff;
      } else if (monthlyDiff < 0) {
        // Comprar es más barato este mes: el comprador invierte la diferencia
        const buyerSave = -monthlyDiff;
        buySidePortfolio += buyerSave;
        buySideContrib += buyerSave;
      }
    }

    homeValue *= 1 + input.annualHomeAppreciationPct / 100;
    currentRent *= 1 + input.annualRentIncreasePct / 100;

    // Liquidación simétrica al final de cada año:
    // - Vivienda: -3% costes de venta - hipoteca pendiente - déficit inicial de gastos si existiera + cartera lateral neta de IRPF ahorro
    const buySideTax = calculateSpanishSavingsTax(Math.max(0, buySidePortfolio - buySideContrib));
    const buyNetWorth =
      homeValue * 0.97 - mortgageBalance - savingsShortfall + (buySidePortfolio - buySideTax);

    // - Inquilino: cartera neta de IRPF del ahorro España (19%–30%) sobre plusvalía acumulada
    const rentTax = calculateSpanishSavingsTax(Math.max(0, rentPortfolio - rentContrib));
    const rentNetWorth = Math.max(0, rentPortfolio - rentTax);

    if (breakEvenYear === null && buyNetWorth >= rentNetWorth) {
      breakEvenYear = y;
    }

    yearlyComparison.push({
      year: y,
      buyNetWorth,
      rentNetWorth,
      buyCumulativeOutflow,
      rentCumulativeOutflow,
    });
  }

  const last = yearlyComparison[yearlyComparison.length - 1];
  const diff = last.buyNetWorth - last.rentNetWorth;
  const winner: RentVsBuyResult['winner'] =
    Math.abs(diff) < 1000 ? 'tie' : diff > 0 ? 'buy' : 'rent';

  return {
    monthlyMortgagePayment: monthlyMortgage,
    savingsShortfall,
    buyNetWorthAtHorizon: last.buyNetWorth,
    rentNetWorthAtHorizon: last.rentNetWorth,
    winner,
    netWorthAdvantage: Math.abs(diff),
    breakEvenYear,
    yearlyComparison,
  };
}
