import React, { createContext, useContext, useState, useEffect } from 'react';

const DarkModeContext = createContext();
const LanguageContext = createContext();
const OnlineContext = createContext();
const ScanContext = createContext();

export const useTheme = () => useContext(DarkModeContext);
export const useLang = () => useContext(LanguageContext);
export const useOnline = () => useContext(OnlineContext);
export const useScan = () => useContext(ScanContext);

export function AppProviders({ children }) {
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('en');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [scanContext, setScanContext] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <DarkModeContext.Provider value={{ darkMode, setDarkMode }}>
      <LanguageContext.Provider value={{ language, setLanguage }}>
        <OnlineContext.Provider value={{ isOnline }}>
          <ScanContext.Provider value={{ scanContext, setScanContext }}>
            {children}
          </ScanContext.Provider>
        </OnlineContext.Provider>
      </LanguageContext.Provider>
    </DarkModeContext.Provider>
  );
}
