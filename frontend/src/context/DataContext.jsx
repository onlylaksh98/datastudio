import React, { createContext, useState, useEffect } from 'react';
import { sendHeartbeat } from '../services/api';

export const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [modelResults, setModelResults] = useState([]);
  
  // Theme state: 'light' | 'dark' | 'system'
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('datasci_theme') || 'light';
  });
  
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('datasci_theme') || 'light';
    if (saved === 'dark') return true;
    if (saved === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches;
    return false;
  });

  const isDataLoaded = !!datasetInfo;

  const applyTheme = (targetTheme) => {
    let isDark = false;
    if (targetTheme === 'dark') {
      isDark = true;
    } else if (targetTheme === 'light') {
      isDark = false;
    } else if (targetTheme === 'system') {
      isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  };

  const setTheme = (newTheme) => {
    setThemeState(newTheme);
    localStorage.setItem('datasci_theme', newTheme);
    applyTheme(newTheme);
  };

  const toggleDarkMode = () => {
    const nextTheme = darkMode ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  useEffect(() => {
    applyTheme(theme);

    // If system theme, listen to OS changes
    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = (e) => {
        applyTheme('system');
      };
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [theme]);

  // Periodic session heartbeat for active user monitoring (every 30s)
  useEffect(() => {
    const checkAndPing = async () => {
      const token = localStorage.getItem('datasci_token');
      if (token) {
        try {
          await sendHeartbeat();
        } catch (e) {
          // silently ignore heartbeat network blip
        }
      }
    };
    checkAndPing();
    const interval = setInterval(checkAndPing, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <DataContext.Provider value={{
      datasetInfo, setDatasetInfo,
      isDataLoaded,
      modelResults, setModelResults,
      theme, setTheme,
      darkMode, toggleDarkMode
    }}>
      {children}
    </DataContext.Provider>
  );
};
