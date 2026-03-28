import React from 'react';
import { useTheme, useLang, useOnline } from '../contexts/AppContext';
import { Leaf, Moon, Sun, Wifi, WifiOff, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LANGS = [
  { code: 'en', name: 'English', label: 'EN', flag: '🇬🇧' },
  { code: 'hi', name: 'हिंदी', label: 'HI', flag: '🇮🇳' },
  { code: 'mr', name: 'मराठी', label: 'MR', flag: '🇮🇳' },
];

export default function Header() {
  const { darkMode, setDarkMode } = useTheme();
  const { language, setLanguage } = useLang();
  const { isOnline } = useOnline();

  const [langOpen, setLangOpen] = React.useState(false);

  // Close dropdown when clicking outside
  const langRef = React.useRef(null);
  React.useEffect(() => {
    function handleClickOutside(event) {
      if (langRef.current && !langRef.current.contains(event.target)) {
        setLangOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentLang = LANGS.find(l => l.code === language) || LANGS[0];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-gray-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
      <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <motion.div 
          initial={{ opacity: 0, x: -10 }} 
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-500/30">
            <Leaf size={18} className="text-white" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-gray-900 dark:text-white leading-tight tracking-tight">AgroLens AI</div>
            <div className="text-[10px] font-medium text-green-600 dark:text-green-400 leading-tight uppercase tracking-wider">Smart Crop Care</div>
          </div>
        </motion.div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 border-none">
          {/* Online indicator */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] uppercase tracking-wider font-bold transition-colors ${isOnline
              ? 'bg-green-100/80 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200/50 dark:border-green-800/50'
              : 'bg-red-100/80 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200/50 dark:border-red-800/50'
              }`}
          >
            {isOnline ? <Wifi size={10} className="animate-pulse" /> : <WifiOff size={10} />}
            <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
          </motion.div>

          {/* Language Selector */}
          <div className="relative" ref={langRef}>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setLangOpen(!langOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all shadow-sm ${langOpen ? 'bg-gray-50 dark:bg-slate-800 ring-2 ring-blue-500/20' : 'bg-white/50 dark:bg-slate-900/50'}`}
            >
              <Globe size={14} className="text-blue-500" />
              <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{currentLang.label}</span>
            </motion.button>
            <AnimatePresence>
              {langOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-36 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-700 overflow-hidden"
                >
                  <div className="p-1.5 flex flex-col">
                    {LANGS.map(l => (
                      <button
                        key={l.code}
                        onClick={() => { setLanguage(l.code); setLangOpen(false); }}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all w-full text-left ${language === l.code ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                      >
                        <span className="text-base">{l.flag}</span>
                        {l.name}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dark Mode Toggle */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setDarkMode(!darkMode)}
            className="w-9 h-9 rounded-xl bg-white/50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-all shadow-sm"
          >
            <AnimatePresence mode="wait">
              {darkMode ? (
                <motion.div key="moon" initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 90 }} transition={{ duration: 0.2 }}>
                  <Sun size={16} />
                </motion.div>
              ) : (
                <motion.div key="sun" initial={{ opacity: 0, rotate: 90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -90 }} transition={{ duration: 0.2 }}>
                  <Moon size={16} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
