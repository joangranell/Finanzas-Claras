import { useApp } from '../store/AppContext';

export function useChartTheme() {
  const { darkMode } = useApp();

  return {
    darkMode,
    gridStroke: darkMode ? '#334155' : '#cbd5e1',
    axisTick: {
      fill: darkMode ? '#cbd5e1' : '#475569',
      fontSize: 11,
    },
    tooltipContentStyle: {
      backgroundColor: darkMode ? '#0f172a' : '#ffffff',
      borderColor: darkMode ? '#334155' : '#e2e8f0',
      borderRadius: '12px',
      color: darkMode ? '#f8fafc' : '#0f172a',
      boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
      fontSize: '12px',
    },
    tooltipLabelStyle: {
      color: darkMode ? '#f8fafc' : '#0f172a',
      fontWeight: 700,
      marginBottom: '4px',
    },
    tooltipItemStyle: {
      color: darkMode ? '#e2e8f0' : '#334155',
      fontWeight: 600,
    },
    barCursor: {
      fill: darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.05)',
    },
  };
}
