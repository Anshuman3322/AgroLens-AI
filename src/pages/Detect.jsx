import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, X, Scan, CheckCircle, AlertTriangle, Info, Mic, Volume2, Leaf, ChevronDown, ChevronUp, Zap, RotateCcw, FlaskConical, Stethoscope, Shield, Pill, Download, Image as ImageIcon, Sparkles } from 'lucide-react';
import { mockAIAnalysis, SAMPLE_IMAGES } from '../services/mockAI';
import { predictDisease, downloadReport } from '../services/api';
import { getMockWeatherRisk } from '../services/mockWeather';
import { useLang, useScan } from '../contexts/AppContext';

const SEVERITY_CONFIG = {
  healthy: { color: 'green', label: 'Healthy', emoji: '✅', bg: 'bg-green-50/50 dark:bg-green-900/10', border: 'border-green-200 dark:border-green-800/50', text: 'text-green-700 dark:text-green-400', badge: 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400' },
  mild: { color: 'yellow', label: 'Mild', emoji: '🟡', bg: 'bg-amber-50/50 dark:bg-amber-900/10', border: 'border-amber-200 dark:border-amber-800/50', text: 'text-amber-700 dark:text-amber-400', badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' },
  moderate: { color: 'orange', label: 'Moderate', emoji: '🟠', bg: 'bg-orange-50/50 dark:bg-orange-900/10', border: 'border-orange-200 dark:border-orange-800/50', text: 'text-orange-700 dark:text-orange-400', badge: 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400' },
  critical: { color: 'red', label: 'Critical', emoji: '🔴', bg: 'bg-red-50/50 dark:bg-red-900/10', border: 'border-red-300 dark:border-red-800/50', text: 'text-red-700 dark:text-red-400', badge: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400' },
};

function ScanAnimation({ progress }) {
  return (
    <div className="flex flex-col items-center gap-6 py-10 px-4">
      <div className="relative w-36 h-36">
        {/* Modern Skeleton/Pulse rings */}
        <div className="absolute inset-0 rounded-full border border-green-400/30 pulse-ring bg-green-50 dark:bg-green-900/10" />
        <div className="absolute inset-4 rounded-full border border-green-400/50 pulse-ring bg-green-100/50 dark:bg-green-900/20" style={{ animationDelay: '0.5s' }} />
        {/* Inner circle - Glowing */}
        <div className="absolute inset-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-[0_0_30px_rgba(52,211,153,0.5)] z-10">
          <Scan size={36} className="text-white" />
        </div>
        {/* Scanning line */}
        <div className="absolute inset-8 z-20 rounded-full overflow-hidden">
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent scan-animation shadow-[0_0_10px_white]" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-blue-600 dark:from-green-400 dark:to-blue-400">
          AI Analysis in Progress...
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">Running advanced EfficientNet models</p>
      </div>
      <div className="w-full max-w-xs bg-gray-100 dark:bg-slate-700/50 rounded-full h-2.5 overflow-hidden shadow-inner">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-green-400 to-blue-500 relative"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        >
          <div className="absolute inset-0 bg-white/20 shimmer-bg" />
        </motion.div>
      </div>
      <motion.p 
        key={progress}
        initial={{ scale: 1.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-green-600 dark:text-green-400 font-black text-2xl -mt-2"
      >
        {progress}%
      </motion.p>
    </div>
  );
}

function DiseaseResultCard({ result, onSpeak, onDownload }) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('organic');
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const { language } = useLang();
  const config = SEVERITY_CONFIG[result.severity] || SEVERITY_CONFIG.mild;

  const handleDownloadClick = async () => {
    await onDownload(result);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`relative overflow-hidden rounded-3xl border-2 ${config.border} bg-white/80 dark:bg-slate-800/80 backdrop-blur-2xl shadow-xl mb-6`}
    >
      {/* Decorative Gradient Background */}
      <div className={`absolute top-0 right-0 w-64 h-64 bg-${config.color}-200/30 dark:bg-${config.color}-900/30 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none`} />

      {/* Header */}
      <div className="p-6 relative z-10">
        <div className="flex items-start justify-between mb-5">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-black uppercase tracking-wider px-3 py-1.5 rounded-full ${config.badge} shadow-sm border border-${config.color}-200 dark:border-${config.color}-800`}>
                {config.emoji} {config.label} Issue
              </span>
            </div>
            <h3 className={`text-2xl font-black mb-1 ${config.text} drop-shadow-sm`}>{result.disease}</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium italic mb-2">{result.scientific}</p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-700/50 text-xs font-semibold text-gray-700 dark:text-gray-300">
              <Leaf size={12} className="text-green-500" />
              Crop: {result.crop} {result.emoji}
            </div>
          </div>
          
          <div className="text-center ml-4 bg-white dark:bg-slate-900 rounded-2xl p-3 shadow-sm border border-gray-100 dark:border-slate-700 min-w-[80px]">
            <div className="relative flex items-center justify-center">
              <svg className="w-14 h-14 transform -rotate-90">
                <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="4" className="text-gray-100 dark:text-slate-700 fill-none" />
                <motion.circle 
                  cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="4" fill="none"
                  strokeDasharray={`${2 * Math.PI * 24}`}
                  initial={{ strokeDashoffset: 2 * Math.PI * 24 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 24 * (1 - result.confidence / 100) }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className={`${result.severity === 'critical' ? 'text-red-500' : result.severity === 'moderate' ? 'text-amber-500' : 'text-green-500'}`}
                />
              </svg>
              <div className={`absolute text-lg font-black ${config.text}`}>{result.confidence}<span className="text-[10px]">%</span></div>
            </div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mt-2">AI Score</div>
          </div>
        </div>

        {/* Explanation */}
        <div className="bg-white/90 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl p-4 mb-4 shadow-sm border border-gray-100/50 dark:border-slate-700/50">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-gray-800 dark:text-gray-200 uppercase tracking-widest flex items-center gap-1.5 ">
              🧑‍🌾 In Simple Words
            </span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSpeak(language === 'hi' ? result.explanation_hi : language === 'mr' ? result.explanation_mr : result.explanation_en)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold transition-colors hover:bg-blue-100"
            >
              <Volume2 size={14} /> Listen
            </motion.button>
          </div>
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed font-medium">
            {language === 'hi' ? result.explanation_hi : language === 'mr' ? result.explanation_mr : result.explanation_en}
          </p>
        </div>

        {/* Action Plan */}
        <div className="mb-5 bg-white/50 dark:bg-slate-900/30 rounded-2xl p-4">
          <h4 className="font-black text-gray-900 dark:text-white mb-4 flex items-center gap-2 text-sm uppercase tracking-wide">
            <Zap size={18} className="text-amber-500 drop-shadow-sm" /> 
            Action Plan
          </h4>
          <div className="space-y-0">
            {result.solution_steps.map((step, idx) => (
              <div key={idx} className="flex gap-4 relative">
                <div className="flex flex-col items-center z-10">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shadow-sm flex-shrink-0 ${
                    idx === 0 ? 'bg-gradient-to-br from-red-400 to-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-600'
                  }`}>
                    {idx + 1}
                  </div>
                  {idx < result.solution_steps.length - 1 && (
                    <div className="w-0.5 h-full bg-gray-200 dark:bg-slate-700 absolute top-8 bottom-0 left-[15px]" />
                  )}
                </div>
                <div className="pb-6 pt-1">
                  <span className="text-xs font-black bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded mr-2 uppercase tracking-wide">{step.day}</span>
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{step.action}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleDownloadClick}
            className={`flex-1 py-3.5 rounded-2xl font-black text-sm shadow-lg flex items-center justify-center gap-2 transition-all border ${
              downloadSuccess 
              ? 'bg-green-500 text-white border-green-500 shadow-green-500/30' 
              : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-400 shadow-blue-500/20 hover:shadow-blue-500/40'
            }`}
          >
             {downloadSuccess ? (
               <><CheckCircle size={18} /> Report Downloaded!</>
             ) : (
               <><Download size={18} /> Download Full Report</>
             )}
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setExpanded(!expanded)}
            className="flex-1 py-3.5 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200 shadow-sm border border-gray-200 dark:border-slate-700 transition-colors hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            {expanded ? 'Hide Details' : 'View Core Info'}
          </motion.button>
        </div>
      </div>

      {/* Expanded Content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pb-6 overflow-hidden relative z-10 border-t border-gray-100 dark:border-slate-700/50 pt-4"
          >
            {/* Solution Tabs */}
            <div className="flex gap-2 mb-4 bg-gray-100/50 dark:bg-slate-900/50 p-1.5 rounded-2xl">
              {['organic', 'chemical', 'prevention'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold capitalize transition-all ${
                    activeTab === tab
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
                >
                  {tab === 'organic' ? '🌿 Organic' : tab === 'chemical' ? '⚗️ Chemical' : '🛡️ Prevent'}
                </button>
              ))}
            </div>
            <div className="space-y-2.5">
              {(activeTab === 'prevention' ? result.prevention : result[activeTab]).map((item, idx) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.1 }}
                  key={idx} 
                  className="flex items-start gap-3 p-3 bg-white/60 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm"
                >
                  <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{item}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fertilizer Cards */}
      {result.dataset_info?.fertilizers?.length > 0 && (
        <div className="px-6 pb-6 relative z-10">
          <h4 className="font-black text-gray-900 dark:text-white mb-4 mt-2 flex items-center gap-2 text-sm uppercase tracking-wide">
            <Leaf size={18} className="text-green-500 drop-shadow-sm" /> Smart Treatments
          </h4>
          <div className="space-y-3">
            {result.dataset_info.fertilizers.map((fert, idx) => (
              <motion.div 
                whileHover={{ y: -2 }}
                key={idx} 
                className={`p-4 rounded-2xl border-2 transition-all ${fert.is_best ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 shadow-md shadow-amber-500/10' : 'border-gray-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 shadow-sm'}`}
              >
                {fert.is_best && (
                  <div className="flex items-center gap-1 mb-2 text-xs font-black text-amber-600 dark:text-amber-400 tracking-wide">
                    <Sparkles size={12} /> BEST MATCH
                  </div>
                )}
                <div className="flex justify-between items-start mb-3">
                  <h5 className="font-black text-gray-900 dark:text-white text-base">{fert.name}</h5>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg ${fert.type === 'organic' ? 'bg-green-100 text-green-700 dark:bg-green-900/30' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30'}`}>
                    {fert.type}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                     { label: 'Cost', value: `₹${fert.cost}` },
                     { label: 'Eco', value: `${fert.eco_score}/10` },
                     { label: 'Stock', value: `${fert.availability}/10` }
                  ].map((stat, i) => (
                    <div key={i} className="text-center bg-white/50 dark:bg-slate-900/50 p-2 rounded-xl border border-gray-100 dark:border-slate-700">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">{stat.label}</div>
                      <div className="text-sm font-black text-gray-800 dark:text-gray-200">{stat.value}</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

const INSIGHT_TABS = [
  { key: 'causes', label: 'Causes', emoji: '🔬', icon: FlaskConical, color: 'purple' },
  { key: 'symptoms', label: 'Symptoms', emoji: '🩺', icon: Stethoscope, color: 'blue' },
  { key: 'prevention', label: 'Prevention', emoji: '🛡️', icon: Shield, color: 'green' },
  { key: 'treatment', label: 'Treatment', emoji: '💊', icon: Pill, color: 'red' },
];

const INSIGHT_COLORS = {
  purple: { active: 'bg-purple-500 text-white shadow-md shadow-purple-500/30', inactive: 'bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-300 hover:bg-gray-100', item: 'bg-purple-50/50 dark:bg-purple-900/10 border-purple-100 dark:border-purple-800/30 text-purple-800 dark:text-purple-300', icon: 'text-purple-500', header: 'from-purple-500 to-violet-600' },
  blue: { active: 'bg-blue-500 text-white shadow-md shadow-blue-500/30', inactive: 'bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-300 hover:bg-gray-100', item: 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/30 text-blue-800 dark:text-blue-300', icon: 'text-blue-500', header: 'from-blue-500 to-cyan-600' },
  green: { active: 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30', inactive: 'bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-300 hover:bg-gray-100', item: 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30 text-emerald-800 dark:text-emerald-300', icon: 'text-emerald-500', header: 'from-emerald-500 to-green-600' },
  red: { active: 'bg-red-500 text-white shadow-md shadow-red-500/30', inactive: 'bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-300 hover:bg-gray-100', item: 'bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-800/30 text-red-800 dark:text-red-300', icon: 'text-red-500', header: 'from-red-500 to-rose-600' },
};

function AIInsightsSection({ recommendations }) {
  const [activeTab, setActiveTab] = useState('causes');
  const [isOpen, setIsOpen] = useState(true);

  if (!recommendations || (!recommendations.causes && !recommendations.symptoms && !recommendations.prevention && !recommendations.treatment)) {
    return null;
  }

  const currentTab = INSIGHT_TABS.find(t => t.key === activeTab);
  const colors = INSIGHT_COLORS[currentTab?.color || 'purple'];
  const items = recommendations[activeTab] || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mb-6 rounded-3xl border border-gray-100 dark:border-slate-700/50 overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl shadow-xl shadow-slate-200/50 dark:shadow-none"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-5 py-4 flex items-center justify-between bg-gradient-to-r ${colors.header} text-white transition-opacity hover:opacity-95`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
             <Sparkles size={16} className="text-white" />
          </div>
          <span className="font-black text-sm uppercase tracking-widest">Grok AI Insights</span>
        </div>
        {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-5">
              <div className="grid grid-cols-4 gap-2 mb-5">
                {INSIGHT_TABS.map((tab) => {
                  const tabColors = INSIGHT_COLORS[tab.color];
                  const isActive = activeTab === tab.key;
                  const hasItems = recommendations[tab.key]?.length > 0;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      disabled={!hasItems}
                      className={`py-3 px-1 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex flex-col items-center gap-1.5 ${
                        isActive ? tabColors.active : tabColors.inactive
                      } ${!hasItems ? 'opacity-30 cursor-not-allowed grayscale' : ''}`}
                    >
                      <tab.icon size={18} />
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-2.5"
                >
                  {items.map((item, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`flex items-start gap-3.5 p-3.5 rounded-2xl border ${colors.item}`}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${colors.active} text-white text-xs font-black shadow-sm`}>
                        {idx + 1}
                      </div>
                      <span className="text-sm font-medium leading-relaxed">{item}</span>
                    </motion.div>
                  ))}
                  {items.length === 0 && (
                    <p className="text-sm text-gray-400 font-medium text-center py-6">No data available for this category.</p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Detect() {
  const { language } = useLang();
  const { setScanContext } = useScan();
  const [images, setImages] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [results, setResults] = useState([]);
  const [weatherRisk, setWeatherRisk] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  
  const fileInputRef = useRef();

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setIsCameraOpen(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Camera access denied or unavailable. Please upload an image instead.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
      addFilesToList([file]);
      stopCamera();
    }, 'image/jpeg');
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    addFilesToList(files);
  };

  const addFilesToList = (files) => {
    if (images.length + files.length > 3) {
      alert('Maximum 3 images allowed');
      return;
    }
    const newImages = files.map(file => ({
      id: Date.now() + Math.random(),
      file,
      url: URL.createObjectURL(file),
      name: file.name,
      result: null,
    }));
    setImages(prev => [...prev, ...newImages]);
    setResults([]);
  };

  const loadSampleImages = () => {
    const samples = SAMPLE_IMAGES.map(s => ({
      id: s.id,
      file: null,
      url: s.url,
      name: s.name,
      isSample: true,
      preloadedResult: s.disease,
      result: null,
    }));
    setImages(samples);
    setResults([]);
  };

  const removeImage = (id) => {
    setImages(prev => prev.filter(img => img.id !== id));
    setResults([]);
  };

  const runAnalysis = async () => {
    if (images.length === 0) return;
    setScanning(true);
    setScanProgress(0);
    setResults([]);

    const progressInterval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 90) { clearInterval(progressInterval); return 90; }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 500);

    try {
      const analysisPromises = images.map(img =>
        img.isSample && img.preloadedResult
          ? new Promise(resolve => setTimeout(() => resolve({ ...img.preloadedResult, timestamp: new Date().toISOString() }), 3500))
          : img.file
            ? predictDisease(img.file, language)
            : mockAIAnalysis(img.file)
      );
      const analysisResults = await Promise.all(analysisPromises);
      clearInterval(progressInterval);
      setScanProgress(100);
      
      setTimeout(() => {
        setResults(analysisResults);
        
        let currentDiagnosis = null;
        if (analysisResults.length > 0) {
          const critical = analysisResults.find((r) => r.severity === 'critical');
          currentDiagnosis = critical || analysisResults.find((r) => r.severity === 'moderate') || analysisResults[0];
          setScanContext(`Disease: ${currentDiagnosis.disease}, Severity: ${currentDiagnosis.severity}, Confidence: ${currentDiagnosis.confidence}%`);
        } else {
          setScanContext(null);
        }

        setScanning(false);
        setScanProgress(0);
      }, 800);
    } catch (err) {
      clearInterval(progressInterval);
      setScanning(false);
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const localeMap = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN' };
      utterance.lang = localeMap[language] || 'en-US';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const detectLocation = () => {
    setLocationLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const risk = getMockWeatherRisk(pos.coords.latitude, pos.coords.longitude);
          setWeatherRisk(risk);
          setLocationLoading(false);
        },
        () => {
          setWeatherRisk(getMockWeatherRisk(18.52, 73.85));
          setLocationLoading(false);
        }
      );
    } else {
      setWeatherRisk(getMockWeatherRisk(18.52, 73.85));
      setLocationLoading(false);
    }
  };

  const handleDownloadReport = async (result) => {
    try {
      const blob = await downloadReport(result);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `AgroLens_${result.disease.replace(/ /g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download report: ' + err.message);
    }
  };

  const getFinalDiagnosis = () => {
    if (results.length === 0) return null;
    const critical = results.find(r => r.severity === 'critical');
    if (critical) return { ...critical, multiImage: results.length > 1 };
    const moderate = results.find(r => r.severity === 'moderate');
    return { ...(moderate || results[0]), multiImage: results.length > 1 };
  };

  const finalDiagnosis = getFinalDiagnosis();

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-900 page-enter">
      <div className="max-w-md mx-auto px-4 py-8">
        
        {/* Modern Hero Section */}
        {results.length === 0 && !scanning && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-green-500 to-blue-600 text-white shadow-2xl shadow-green-500/20 p-8 flex flex-col justify-center items-center text-center glow-green"
          >
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-blue-400/20 rounded-full blur-3xl pointer-events-none"></div>
            
            <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md mb-4 shadow-inner border border-white/20">
               <Sparkles className="text-white" size={28} />
            </div>
            <h1 className="text-3xl font-black mb-3 tracking-tight leading-tight">AI-Powered Smart<br/>Farming Assistant</h1>
            <p className="text-green-50 text-sm font-medium opacity-90 max-w-[250px]">Instant disease detection, insights, & tailored solutions.</p>
          </motion.div>
        )}

        {/* Weather Risk Banner */}
        {!scanning && results.length === 0 && (
          <div className="mb-8">
             {!weatherRisk ? (
               <motion.button
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 whileHover={{ scale: 1.02 }}
                 whileTap={{ scale: 0.98 }}
                 onClick={detectLocation}
                 disabled={locationLoading}
                 className="w-full py-4 px-5 rounded-2xl bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 flex items-center gap-4 shadow-sm border border-gray-100 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all font-bold"
               >
                 <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-500 shrink-0">
                    {locationLoading ? <RotateCcw size={18} className="animate-spin" /> : <Shield size={18} />}
                 </div>
                 <div className="flex-1 text-left">
                   <div className="text-sm">{locationLoading ? 'Analyzing location...' : 'Check Weather Disease Risk'}</div>
                   <div className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5">Based on local forecast</div>
                 </div>
               </motion.button>
             ) : (
               <motion.div
                 initial={{ opacity: 0, scale: 0.95 }}
                 animate={{ opacity: 1, scale: 1 }}
                 className={`p-5 rounded-3xl border-2 shadow-sm ${
                   weatherRisk.risk === 'high' ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/50' :
                   weatherRisk.risk === 'medium' ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50' :
                   'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800/50'
                 }`}
               >
                 <div className="flex items-start gap-4">
                   <span className="text-3xl drop-shadow-md">{weatherRisk.risk === 'high' ? '🔴' : weatherRisk.risk === 'medium' ? '🟡' : '🟢'}</span>
                   <div className="flex-1">
                     <p className={`font-black text-base leading-tight ${
                       weatherRisk.risk === 'high' ? 'text-red-700 dark:text-red-400' :
                       weatherRisk.risk === 'medium' ? 'text-amber-700 dark:text-amber-400' :
                       'text-green-700 dark:text-green-400'
                     }`}>{weatherRisk.alert}</p>
                     <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mt-1">{weatherRisk.reason}</p>
                     <div className="flex gap-4 mt-3 bg-white/50 dark:bg-slate-900/50 p-2 rounded-xl inline-flex font-bold text-xs">
                       <span className="text-gray-700 dark:text-gray-300">🌡️ {weatherRisk.temp}</span>
                       <span className="text-gray-700 dark:text-gray-300">💧 {weatherRisk.humidity}</span>
                     </div>
                   </div>
                   <button onClick={() => setWeatherRisk(null)} className="text-gray-400 hover:text-gray-700 transition-colors w-8 h-8 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shrink-0">
                     <X size={14} />
                   </button>
                 </div>
               </motion.div>
             )}
          </div>
        )}

        {/* Live Camera Modal */}
        <AnimatePresence>
          {isCameraOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center backdrop-blur-md"
            >
              <div className="relative w-full max-w-md bg-black rounded-3xl overflow-hidden shadow-2xl">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-[75vh] object-cover"
                  onLoadedMetadata={() => videoRef.current.play()}
                />
                
                <div className="absolute top-6 left-6 right-6 flex justify-between items-center pointer-events-none">
                   <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full text-white text-xs font-bold tracking-widest pointer-events-auto">
                     SCAN CROP
                   </div>
                   <button 
                     onClick={stopCamera}
                     className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white backdrop-blur-md transition-all pointer-events-auto"
                   >
                     <X size={20} />
                   </button>
                </div>
                
                <div className="absolute bottom-10 left-0 right-0 flex justify-center pb-safe">
                  <motion.button 
                    whileTap={{ scale: 0.9 }}
                    onClick={capturePhoto}
                    className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                  >
                    <div className="w-16 h-16 bg-white rounded-full"></div>
                  </motion.button>
                </div>

                {/* Scanners UI Overlay */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-white/30 rounded-3xl pointer-events-none flex items-center justify-center">
                   <div className="w-8 h-8 border-t-4 border-l-4 border-white absolute top-0 left-0 rounded-tl-xl" />
                   <div className="w-8 h-8 border-t-4 border-r-4 border-white absolute top-0 right-0 rounded-tr-xl" />
                   <div className="w-8 h-8 border-b-4 border-l-4 border-white absolute bottom-0 left-0 rounded-bl-xl" />
                   <div className="w-8 h-8 border-b-4 border-r-4 border-white absolute bottom-0 right-0 rounded-br-xl" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drag-and-Drop Image Upload Area */}
        {!scanning && results.length === 0 && !isCameraOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-700/50 p-2 mb-6"
          >
            <div
              onClick={() => !images.length && fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
                 images.length === 0 
                 ? 'border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-900/10 hover:bg-green-50 dark:hover:bg-green-900/20' 
                 : 'border-transparent bg-transparent p-4'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              {images.length === 0 ? (
                <motion.div whileHover={{ scale: 1.02 }} className="flex flex-col items-center">
                  <div className="w-20 h-20 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center mb-5 shadow-lg shadow-green-500/10 ring-8 ring-green-100 dark:ring-green-900/30">
                    <ImageIcon size={32} className="text-green-500" />
                  </div>
                  <p className="font-black text-gray-900 dark:text-white mb-2 text-lg">Upload Leaf Images</p>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 bg-white/60 dark:bg-slate-800/60 px-4 py-1.5 rounded-full inline-block">Drag & drop or click to browse</p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <AnimatePresence>
                  {images.map((img) => (
                    <motion.div 
                      key={img.id} 
                      initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                      className="relative group aspect-square rounded-2xl overflow-hidden shadow-md"
                    >
                      <img src={img.url} alt={img.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <button
                        onClick={(e) => { e.stopPropagation(); removeImage(img.id); }}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-red-500 flex items-center justify-center shadow-lg backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    </motion.div>
                  ))}
                  </AnimatePresence>
                  {images.length < 3 && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="aspect-square rounded-2xl border-2 border-dashed border-gray-300 dark:border-slate-600 flex flex-col items-center justify-center bg-gray-50 dark:bg-slate-700/50 hover:bg-gray-100 dark:hover:bg-slate-700 hover:border-green-400 transition-colors"
                    >
                      <Upload size={24} className="text-gray-400 mb-2" />
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Add More</span>
                    </motion.button>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons within card when empty */}
            {images.length === 0 && (
              <div className="grid grid-cols-2 gap-3 px-4 pb-4">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={openCamera}
                  className="py-4 rounded-2xl bg-gray-900 dark:bg-white flex items-center justify-center gap-2 text-white dark:text-gray-900 font-bold shadow-lg shadow-gray-900/20"
                >
                  <Camera size={20} />
                  <span>Use Camera</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={loadSampleImages}
                  className="py-4 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center gap-2 text-amber-700 dark:text-amber-400 font-bold shadow-sm"
                >
                  <Zap size={20} />
                  <span>Try Demo</span>
                </motion.button>
              </div>
            )}
          </motion.div>
        )}

        {/* Analyze Button */}
        <AnimatePresence>
          {images.length > 0 && !scanning && results.length === 0 && (
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={runAnalysis}
              className="w-full py-4 rounded-[2rem] bg-gradient-to-r from-green-500 to-emerald-600 text-white font-black text-xl flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(34,197,94,0.4)] glow-green mb-6"
            >
              <Scan size={26} />
              Analyze {images.length} Image{images.length > 1 ? 's' : ''}
            </motion.button>
          )}
        </AnimatePresence>

        {/* Scanning State */}
        <AnimatePresence>
          {scanning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-slate-200/50 dark:shadow-none border border-white dark:border-slate-700/50 p-6 overflow-hidden relative"
            >
              <ScanAnimation progress={scanProgress} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results section */}
        <AnimatePresence>
          {results.length > 0 && !scanning && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
              
              {/* Reset state Header */}
               <div className="flex justify-between items-center mb-6">
                 <h2 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400">
                   Analysis Report
                 </h2>
                 <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { setImages([]); setResults([]); }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-gray-200 dark:bg-slate-700 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-300"
                  >
                    <RotateCcw size={14} /> New Scan
                  </motion.button>
               </div>

              {results.length > 1 && finalDiagnosis && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-8 p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 -mr-10 -mt-10 opacity-20"><Leaf size={150} /></div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="px-2.5 py-1 rounded bg-white/20 text-white text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
                        Combined Assessment
                      </div>
                    </div>
                    <h3 className="text-3xl font-black mb-1 leading-tight">{finalDiagnosis.disease}</h3>
                    <div className="flex items-center gap-3 mt-4">
                       <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase tracking-widest ${
                        finalDiagnosis.severity === 'critical' ? 'bg-red-500 text-white' :
                        finalDiagnosis.severity === 'moderate' ? 'bg-amber-500 text-white' : 'bg-green-500 text-white'
                      }`}>
                        {finalDiagnosis.severity} Risk
                      </span>
                      <span className="text-sm font-medium opacity-80 backdrop-blur-sm bg-white/10 px-3 py-1 rounded-xl">
                         {Math.round(results.reduce((acc, r) => acc + r.confidence, 0) / results.length)}% Overall Confidence
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="space-y-4">
                {results.map((result, idx) => (
                  <React.Fragment key={idx}>
                    {results.length > 1 && <h4 className="font-bold text-gray-500 uppercase tracking-widest text-[10px] pl-2 mt-4">Image {idx + 1}</h4>}
                    <DiseaseResultCard result={result} onSpeak={speakText} onDownload={handleDownloadReport} />
                    <AIInsightsSection recommendations={result.recommendations} />
                  </React.Fragment>
                ))}
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
