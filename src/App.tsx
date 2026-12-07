import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { MortgagePage } from './pages/MortgagePage';
import { LoanPage } from './pages/LoanPage';
import { SeverancePage } from './pages/SeverancePage';
import { CompoundPage } from './pages/CompoundPage';
import { RentVsBuyPage } from './pages/RentVsBuyPage';
import { PayrollPage } from './pages/PayrollPage';
import { DebtCapacityPage } from './pages/DebtCapacityPage';
import { AmortizeVsInvestPage } from './pages/AmortizeVsInvestPage';
import { SubrogationPage } from './pages/SubrogationPage';
import { ComparePage } from './pages/ComparePage';
import { GlossaryPage } from './pages/GlossaryPage';

const RouterView: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'hipoteca':
      return <MortgagePage />;
    case 'prestamo':
      return <LoanPage />;
    case 'finiquito':
      return <SeverancePage />;
    case 'compuesto':
      return <CompoundPage />;
    case 'alquilar-comprar':
      return <RentVsBuyPage />;
    case 'nomina':
      return <PayrollPage />;
    case 'endeudamiento':
      return <DebtCapacityPage />;
    case 'amortizar-invertir':
      return <AmortizeVsInvestPage />;
    case 'subrogacion':
      return <SubrogationPage />;
    case 'comparar':
      return <ComparePage />;
    case 'glosario':
      return <GlossaryPage />;
    case 'home':
    default:
      return <HomePage />;
  }
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <Layout>
        <RouterView />
      </Layout>
    </AppProvider>
  );
};

export default App;
