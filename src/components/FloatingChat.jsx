import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Sparkles, Mic, MicOff, Volume2, VolumeX, RotateCcw, MessageCircle, X, Globe } from 'lucide-react';
import { chatWithBotMultilingual } from '../services/api';
import { useLang, useScan, useTheme } from '../contexts/AppContext';
import useVoice from '../hooks/useVoice';

const LANG_LABELS = {
  en: { name: 'English', flag: '🇬🇧', greeting: "Namaste! 🌾 I'm your AI farming assistant. Ask me anything about crop diseases, pest control, fertilizers, or soil health. I'm here to help!" },
  hi: { name: 'हिंदी', flag: '🇮🇳', greeting: 'नमस्ते! 🌾 मैं आपका AI खेती सहायक हूँ। फसल की बीमारियों, कीट नियंत्रण, उर्वरक या मिट्टी के स्वास्थ्य के बारे में कुछ भी पूछें!' },
  mr: { name: 'मराठी', flag: '🇮🇳', greeting: 'नमस्कार! 🌾 मी तुमचा AI शेती सहाय्यक आहे। पिकांचे रोग, कीड नियंत्रण, खते किंवा मातीच्या आरोग्याबद्दल काहीही विचारा!' },
};

const QUICK_QUESTIONS = {
  en: [
    { emoji: '🍅', text: 'How to prevent tomato blight?' },
    { emoji: '🌾', text: 'Best fertilizer for wheat?' },
  ],
  hi: [
    { emoji: '🍅', text: 'टमाटर के ब्लाइट को कैसे रोकें?' },
    { emoji: '🌾', text: 'गेहूं के लिए सबसे अच्छा खाद?' },
  ],
  mr: [
    { emoji: '🍅', text: 'टोमॅटोच्या ब्लाइटला कसे रोखावे?' },
    { emoji: '🌾', text: 'गव्हासाठी सर्वोत्तम खत?' },
  ],
};

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center flex-shrink-0 shadow-md">
        <Bot size={12} className="text-white" />
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm border border-gray-100 dark:border-slate-700">
        <div className="flex items-center gap-1.5">
          {[0, 0.2, 0.4].map((delay, i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-green-400"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity, delay }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status, lang }) {
  const listeningLabels = { en: '🎤 Listening...', hi: '🎤 सुन रहा है...', mr: '🎤 ऐकत आहे...' };
  const speakingLabels = { en: '🔊 Speaking...', hi: '🔊 बोल रहा है...', mr: '🔊 बोलत आहे...' };
  const configs = {
    listening: { bg: 'bg-red-500', text: listeningLabels[lang] || listeningLabels.en, pulse: true },
    speaking: { bg: 'bg-purple-500', text: speakingLabels[lang] || speakingLabels.en, pulse: false },
  };
  const config = configs[status];
  if (!config) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full ${config.bg} text-white text-[10px] font-bold flex items-center justify-center gap-1.5 shadow-lg whitespace-nowrap`}
    >
      {config.pulse && (
        <motion.div
          className="w-2 h-2 rounded-full bg-white"
          animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      )}
      {config.text}
    </motion.div>
  );
}

function ChatBubble({ message, isUser, onSpeak, isSpeaking }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex items-end gap-1.5 px-3 py-1 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${
          isUser
            ? 'bg-gradient-to-br from-blue-400 to-indigo-500'
            : 'bg-gradient-to-br from-green-400 to-emerald-500'
        }`}
      >
        {isUser ? <User size={12} className="text-white" /> : <Bot size={12} className="text-white" />}
      </div>

      <div className="flex flex-col max-w-[80%]">
        <div
          className={`px-3 py-2 shadow-sm border ${
            isUser
              ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl rounded-br-sm border-transparent'
              : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 rounded-2xl rounded-bl-sm border-gray-100 dark:border-slate-700'
          }`}
        >
          <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{message.text}</p>
        </div>
        <div className={`flex items-center gap-2 mt-0.5 ${isUser ? 'justify-end' : ''}`}>
          <span className={`text-[10px] ${isUser ? 'text-gray-400' : 'text-gray-400 dark:text-gray-500'}`}>
            {message.time}
          </span>
          {!isUser && onSpeak && (
            <button
              onClick={() => onSpeak(message.text, message.lang)}
              className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded-full transition-all ${
                isSpeaking
                  ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600'
                  : 'bg-gray-100 dark:bg-slate-700 text-gray-500 hover:text-green-600'
              }`}
            >
              <Volume2 size={10} /> {isSpeaking ? 'Speaking' : 'Listen'}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function FloatingChat() {
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useLang();
  const { scanContext } = useScan();
  const { darkMode } = useTheme();
  
  const langInfo = LANG_LABELS[language] || LANG_LABELS.en;
  const questions = QUICK_QUESTIONS[language] || QUICK_QUESTIONS.en;

  const {
    isListening, isSpeaking, transcript, voiceError, voiceSupported,
    startListening, stopListening, speak, stopSpeaking,
  } = useVoice();

  const [messages, setMessages] = useState([
    { id: 1, text: langInfo.greeting, isUser: false, time: formatTime() },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [activeStatus, setActiveStatus] = useState(null);
  const [detectedLang, setDetectedLang] = useState(language);
  const messagesEndRef = useRef(null);

  function formatTime() {
    return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  useEffect(() => {
    const info = LANG_LABELS[language] || LANG_LABELS.en;
    if (messages.length === 1 && messages[0].text !== info.greeting) {
       setMessages([{ id: Date.now(), text: info.greeting, isUser: false, time: formatTime() }]);
    }
    setDetectedLang(language);
  }, [language]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    if (isListening && transcript) {
      setInput(transcript);
    }
  }, [transcript, isListening]);

  useEffect(() => {
    if (isListening) setActiveStatus('listening');
    else if (isSpeaking) setActiveStatus('speaking');
    else setActiveStatus(null);
  }, [isListening, isSpeaking]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMsg = { id: Date.now(), text: text.trim(), isUser: true, time: formatTime() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const { response, detectedLanguage } = await chatWithBotMultilingual(text.trim(), language, scanContext);
      const responseLang = detectedLanguage || language;
      setDetectedLang(responseLang);

      const botMsg = { id: Date.now() + 1, text: response, isUser: false, time: formatTime(), lang: responseLang };
      setMessages((prev) => [...prev, botMsg]);

      if (voiceEnabled && isOpen) {
        setTimeout(() => speak(response, responseLang), 300);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: language === 'hi' ? 'माफ कीजिए, कुछ गलत हो गया।' : language === 'mr' ? 'माफ करा, काहीतरी चुकले.' : "Sorry, I couldn't process that.",
          isUser: false,
          time: formatTime(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
      if (transcript.trim()) {
        setTimeout(() => sendMessage(transcript.trim()), 200);
      }
    } else {
      startListening(language, (finalText) => {
        sendMessage(finalText);
      });
    }
  };

  const handleSpeak = (text, msgLang) => {
    if (isSpeaking) stopSpeaking();
    else speak(text, msgLang || language);
  };

  return (
    <>
      {/* Floating Action Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-20 right-4 z-[60] w-14 h-14 rounded-full bg-gradient-to-r from-green-500 to-blue-500 text-white shadow-[0_4px_20px_rgba(34,197,94,0.4)] flex items-center justify-center hover:shadow-[0_4px_25px_rgba(59,130,246,0.6)] transition-all glow-green group"
          >
            <Sparkles size={24} className="group-hover:animate-pulse" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed sm:bottom-24 sm:right-6 bottom-0 right-0 sm:w-[350px] w-full sm:h-[500px] h-[calc(100vh-4rem)] z-[60] sm:rounded-3xl rounded-t-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden ${darkMode ? 'shadow-slate-900/50' : 'shadow-green-500/10'}`}
          >
            {/* Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-green-500 to-blue-500 text-white shadow-md relative z-10 flex justify-between items-center shrink-0">
               <div>
                 <h2 className="font-bold flex items-center gap-1.5 text-sm">
                   <Bot size={16} />
                   Agro AI Assistant
                 </h2>
                 <p className="text-[10px] text-white/80 flex items-center gap-1 mt-0.5">
                   <Globe size={10} />
                   {langInfo.name}
                 </p>
               </div>
               <div className="flex items-center gap-1">
                 <button onClick={() => setVoiceEnabled(!voiceEnabled)} className="w-7 h-7 rounded-xl flex items-center justify-center bg-white/20 hover:bg-white/30 transition-colors">
                    {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                 </button>
                 <button onClick={() => setIsOpen(false)} className="w-7 h-7 rounded-xl flex items-center justify-center bg-white/20 hover:bg-white/30 transition-colors">
                    <X size={16} />
                 </button>
               </div>
            </div>

            <AnimatePresence>
               {activeStatus && <StatusBadge status={activeStatus} lang={language} />}
            </AnimatePresence>

            {/* Quick Questions (only show initially) */}
            {messages.length <= 1 && (
               <div className="px-4 pt-3 pb-1 shrink-0 bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Suggestions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {questions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendMessage(q.text)}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-medium text-gray-700 dark:text-gray-300 shadow-sm hover:border-green-400 dark:hover:border-green-500 transition-colors"
                      >
                        {q.emoji} {q.text}
                      </button>
                    ))}
                  </div>
               </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto py-3 bg-gray-50/30 dark:bg-slate-900/50 relative">
               {messages.map((msg) => (
                 <ChatBubble
                   key={msg.id}
                   message={msg}
                   isUser={msg.isUser}
                   onSpeak={!msg.isUser ? handleSpeak : null}
                   isSpeaking={isSpeaking}
                 />
               ))}
               {isTyping && <TypingIndicator />}
               <div ref={messagesEndRef} className="h-2" />
            </div>

            {/* Input Area */}
            <div className="px-3 py-3 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 shrink-0">
               <div className="flex flex-col gap-2">
                 {/* Voice Error Bubble */}
                 <AnimatePresence>
                   {voiceError && (
                     <motion.div
                       initial={{ opacity: 0, height: 0 }}
                       animate={{ opacity: 1, height: 'auto' }}
                       exit={{ opacity: 0, height: 0 }}
                       className="px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-[10px] font-medium flex items-center gap-1 border border-red-100 dark:border-red-800/30"
                     >
                       <X size={10} onClick={() => stopListening()} className="cursor-pointer" /> {voiceError}
                     </motion.div>
                   )}
                 </AnimatePresence>

                 <div className="flex items-center gap-2">
                   <button
                     onClick={handleMicClick}
                     disabled={isTyping}
                     className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-all shrink-0 ${
                       isListening
                         ? 'bg-red-500 shadow-red-500/40 animate-pulse ring-4 ring-red-500/20'
                         : voiceSupported
                         ? 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-700'
                         : 'bg-gray-100 text-gray-300 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed'
                     }`}
                   >
                     {isListening ? <MicOff size={16} className="text-white" /> : <Mic size={16} />}
                   </button>

                   <div className="flex-1 relative">
                     <input
                       type="text"
                       value={input}
                       onChange={(e) => setInput(e.target.value)}
                       onKeyDown={handleKeyDown}
                       placeholder={isListening ? 'Listening...' : 'Type your question...'}
                       className="w-full pl-4 pr-10 py-2.5 rounded-full bg-gray-100 dark:bg-slate-800 text-[13px] text-gray-800 dark:text-gray-200 border border-transparent outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all placeholder:text-gray-400"
                       disabled={isTyping || isListening}
                     />
                     <button
                       onClick={() => sendMessage(input)}
                       disabled={!input.trim() || isTyping}
                       className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                         input.trim() && !isTyping ? 'bg-gradient-to-r from-green-500 to-blue-500 text-white shadow-sm' : 'text-gray-400'
                       }`}
                     >
                       <Send size={12} className={input.trim() && !isTyping ? "ml-0.5" : ""} />
                     </button>
                   </div>
                 </div>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
