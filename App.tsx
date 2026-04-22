
import React, { useState, useRef, useEffect, Component, ErrorInfo, ReactNode } from 'react';
import { Send, Activity, MessageSquare, Stethoscope, Archive, Compass, GraduationCap, ClipboardList, Loader2, Menu, X, Globe, Users, LayoutGrid, Scale, Paperclip, Image as ImageIcon, Zap, ChevronDown, ChevronRight, AlertCircle } from 'lucide-react';
import { Language, ChatMessage, ScoredSyndrome, UserAccount, TcmDiagnosisResult, AppSettings } from './types';
import { sendMessageToGeminiStream } from './services/geminiService';
import { analyzePatient } from './services/tcmLogic';
import { db, DEFAULT_ADMIN } from './services/db';
import DiagnosisCard from './components/DiagnosisCard';
import PatientFormModal from './components/PatientFormModal';
import WuXingVisualizerModal from './components/WuXingVisualizerModal';
import ScoringAndPointsHub from './components/ScoringAndPointsHub';
import WuXingMasterPanel from './components/WuXingMasterPanel';
import PatientArchivePanel from './components/PatientArchivePanel';
import SyndromeAtlasWindow from './components/SyndromeAtlasWindow';
import AcupuncturePointsPanel from './components/AcupuncturePointsPanel';
import AcupuncturePointRecommender from './components/AcupuncturePointRecommender';
import WuXingEducationPage from './components/WuXingEducationPage';

import InvoiceGeneratorPanel from './components/InvoiceGeneratorPanel';
import BMIKomplitPanel from './components/BMIKomplitPanel';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };
  props: ErrorBoundaryProps;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-rose-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl border border-rose-100 text-center">
            <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Activity className="w-10 h-10 text-rose-600" />
            </div>
            <h1 className="text-2xl font-black text-rose-900 uppercase tracking-tight mb-4">System Error</h1>
            <p className="text-sm text-rose-600 mb-8 font-medium">
              Something went wrong in the TCM Engine. Please try refreshing the page.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-200"
            >
              Refresh Application
            </button>
            {process.env.NODE_ENV === 'development' && (
              <pre className="mt-8 p-4 bg-rose-50 rounded-xl text-[10px] text-rose-800 text-left overflow-auto max-h-40 font-mono">
                {this.state.error?.toString()}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(DEFAULT_ADMIN);
  const [isAuthReady, setIsAuthReady] = useState(true);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    console.log("APP: Current Settings State:", settings);
  }, [settings]);

  const handleResetKeys = async () => {
    if (!settings) return;
    const newKeys = (settings.geminiApiKeys || []).map(k => ({ ...k, isExhausted: false }));
    const newSettings = { ...settings, geminiApiKeys: newKeys };
    setSettings(newSettings);
    await db.settings.update(newSettings);
    window.location.reload();
  };

  // Persist user session to localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('tcm_active_session', JSON.stringify(currentUser));
    } else if (isAuthReady) {
      localStorage.removeItem('tcm_active_session');
    }
  }, [currentUser, isAuthReady]);

  const [dbStatus, setDbStatus] = useState<'testing' | 'connected' | 'error'>('testing');

  useEffect(() => {
    const loadSettings = async () => {
      const s = await db.settings.get();
      if (s) {
        setSettings(s);
      } else {
        setSettings({
          geminiApiKey: '',
          geminiApiKeys: [],
          clinicName: 'TCM Clinic',
          clinicAddress: '',
          clinicPhone: ''
        });
      }
    };
    
    const testDb = async () => {
      try {
        console.log("Supabase: Testing connection...");
        await db.patients.getAll();
        setDbStatus('connected');
        console.log("Supabase: Connection successful!");
      } catch (err) {
        console.error("Supabase: Connection failed", err);
        setDbStatus('error');
      }
    };

    loadSettings();
    testDb();
  }, []);

  // Removed auth state synchronization
  useEffect(() => {
    setIsAuthReady(true);
  }, []);


  const [activePanel, setActivePanel] = useState<'chat' | 'diagnosis' | 'wuxing' | 'wuxing-education' | 'ukom' | 'archive' | 'atlas' | 'invoice' | 'bmi' | 'acupuncture'>('chat');
  const [activeAcupunctureView, setActiveAcupunctureView] = useState<'reference' | 'recommender'>('recommender');
  const [appLanguage, setAppLanguage] = useState<Language>(Language.INDONESIAN);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'model', text: 'Sistem Siap. Masukkan keluhan pasien untuk analisis cepat atau gunakan Form Input Pasien.', timestamp: new Date() }
  ]);
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<{data: string, type: string, name: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);
  const [cdssResults, setCdssResults] = useState<ScoredSyndrome[]>([]);
  const [selectedAtlasId, setSelectedAtlasId] = useState<string | undefined>(undefined);
  const [lastPatientForm, setLastPatientForm] = useState<any>(null);
  const [showAcupunctureRef, setShowAcupunctureRef] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textOverride?: string, analysis?: ScoredSyndrome[], patientData?: any) => {
    const textToSend = textOverride || inputText;
    if ((!textToSend.trim() && !selectedFile) || isLoading) return;

    setIsLoading(true);
    const fileToSend = selectedFile?.data;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: textToSend, timestamp: new Date(), image: fileToSend || undefined };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSelectedFile(null);

    const botMsgId = (Date.now() + 1).toString();
    const loadingText = appLanguage === Language.ENGLISH ? "Analyzing meridian patterns and syndromes..." : "Menganalisis pola meridian dan sindrom...";
    setMessages(prev => [...prev, { id: botMsgId, role: 'model', text: loadingText, timestamp: new Date() }]);

    try {
      const result = await sendMessageToGeminiStream(
        textToSend, 
        fileToSend || undefined, 
        messages, 
        appLanguage, 
        false, 
        analysis || cdssResults,
        settings?.geminiApiKeys,
        undefined, // onChunk
        async (exhaustedKey) => {
          if (settings) {
            const updatedKeys = settings.geminiApiKeys.map(k => 
              k.key === exhaustedKey ? { ...k, isExhausted: true } : k
            );
            const newSettings = { ...settings, geminiApiKeys: updatedKeys };
            setSettings(newSettings);
            await db.settings.update(newSettings);
          }
        }
      );
      
      const response = result.data;
      
      setMessages(prev => prev.map(m => m.id === botMsgId ? { 
        ...m, 
        text: response.conversationalResponse || "Analysis Complete.", 
        tcmResult: response.diagnosis 
      } : m));

      // Save to database if this was triggered by a patient form submission
      if (patientData && response.diagnosis) {
        await db.patients.add({
          id: Date.now().toString(),
          patientName: patientData.patientName || 'Unknown',
          age: patientData.age || '',
          sex: patientData.sex || '',
          phone: patientData.phone || '',
          email: patientData.email || '',
          address: patientData.address || '',
          complaint: patientData.complaint || '',
          symptoms: patientData.symptoms || '',
          selectedSymptoms: patientData.selectedSymptoms || [],
          tongue: patientData.tongue || {},
          pulse: patientData.pulse || {},
          diagnosis: response.diagnosis,
          timestamp: Date.now(),
          medicalHistory: patientData.medicalHistory || '',
          biomedicalDiagnosis: patientData.biomedicalDiagnosis || '',
          icd10: patientData.icd10 || ''
        });
      }
    } catch (error: any) {
      console.error("Chat Error:", error);
      let errorMsg = appLanguage === Language.ENGLISH ? "Failed to process data. Please check your API connection." : "Gagal memproses data. Mohon periksa koneksi API Anda.";
      
      // If the error message is informative, show it
      if (error.message && !error.message.includes("429") && !error.message.includes("quota")) {
        errorMsg = error.message;
      }
      
      setMessages(prev => prev.map(m => m.id === botMsgId ? { ...m, text: errorMsg, isError: true } : m));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedFile({
          data: reader.result as string,
          type: file.type,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = (data: any) => {
    setLastPatientForm(data);
    const results = analyzePatient({ symptoms: data.symptoms, selectedSymptoms: data.selectedSymptoms, tongue: data.tongue, pulse: data.pulse });
    setCdssResults(results);
    setActivePanel('chat');
    const msg = `PATIENT: ${data.patientName}, AGE: ${data.age}, SEX: ${data.sex}, PHONE: ${data.phone || 'N/A'}, EMAIL: ${data.email || 'N/A'}, ADDRESS: ${data.address || 'N/A'}. COMPLAINT: ${data.complaint}. SYMPTOMS: ${data.symptoms} ${data.selectedSymptoms?.join(', ') || ''}. TONGUE: ${data.tongue.body_color}, Coat: ${data.tongue.coating_color} (${data.tongue.coating_quality}), Features: ${data.tongue.special_features?.join(', ') || 'None'}. PULSE: ${data.pulse.qualities?.join(', ') || 'None'}`;
    handleSendMessage(msg, results, data);
  };

  const toggleLanguage = () => {
    setAppLanguage(prev => prev === Language.INDONESIAN ? Language.ENGLISH : Language.INDONESIAN);
  };

  const handleAtlasSelect = (id: string) => {
    setSelectedAtlasId(id);
    setActivePanel('diagnosis');
  };



  // Removed login screen check
  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-purple-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-tcm-primary animate-spin" />
      </div>
    );
  }

  // Use default admin if no user (should always have DEFAULT_ADMIN now)
  const activeUser = currentUser || DEFAULT_ADMIN;

  const SidebarTab = ({ id, label, icon: Icon }: { id: typeof activePanel, label: string, icon: any }) => {
    const isActive = activePanel === id;
    return (
      <button 
        onClick={() => {setActivePanel(id); setIsSidebarOpen(false);}} 
        className={`w-full flex items-center gap-3 p-3.5 rounded-xl text-sm font-bold transition-all duration-200 ${
          isActive 
          ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' 
          : 'bg-transparent text-amber-500/70 hover:bg-amber-950/30 hover:text-amber-400'
        }`}
      >
        <Icon className={`w-5 h-5 ${isActive ? 'text-black' : 'text-amber-500'}`} /> 
        {label}
      </button>
    );
  };

  return (
    <ErrorBoundary>
      <div className="flex h-[100dvh] bg-black text-amber-50 overflow-hidden font-sans selection:bg-amber-500 selection:text-black">
      <PatientFormModal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSubmit={handleFormSubmit} 
        settings={settings}
      />
      <WuXingVisualizerModal isOpen={isVisualizerOpen} onClose={() => setIsVisualizerOpen(false)} />

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-40 w-72 bg-black border-r border-amber-900/30 transform transition-transform duration-300 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col h-[100dvh] md:h-full shadow-2xl md:shadow-none`}>
        <div className="p-6 flex flex-col items-start gap-1 border-b border-amber-900/30 shrink-0">
           <h1 className="text-xl font-black text-amber-500 flex items-center gap-2 tracking-tighter uppercase italic"><Activity className="w-8 h-8" /> TCM PRO</h1>
           <span className="text-[9px] font-black tracking-[0.3em] text-amber-600/80 uppercase">For Professional Therapis</span>
           {isSidebarOpen && <button onClick={() => setIsSidebarOpen(false)} className="absolute top-6 right-6 p-2 bg-amber-950/50 rounded-lg text-amber-500"><X className="w-5 h-5" /></button>}
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-hide">
           <SidebarTab id="chat" label={appLanguage === Language.ENGLISH ? "Diagnostic Chat" : "Chat Diagnosa"} icon={MessageSquare} />
           <SidebarTab id="diagnosis" label="CDSS Auto-Rx" icon={Stethoscope} />
           <SidebarTab id="atlas" label="Atlas Sindrom" icon={LayoutGrid} />
           <SidebarTab id="wuxing" label="Wu Xing Master" icon={Compass} />
           <SidebarTab id="wuxing-education" label="Wu Xing Masterclass" icon={Zap} />
           <SidebarTab id="acupuncture" label="Acupuncture Atlas" icon={Zap} />
           <SidebarTab id="archive" label={appLanguage === Language.ENGLISH ? "Patient Archive" : "Arsip Pasien"} icon={Archive} />
           <SidebarTab id="invoice" label="Invoice Generator" icon={ClipboardList} />
           <SidebarTab id="bmi" label="BMI Komplit" icon={Scale} />
        </nav>
        <div className="p-4 border-t border-amber-900/30 shrink-0 bg-black space-y-3 mb-16 md:mb-0">
           <button onClick={() => setIsFormOpen(true)} className="w-full py-3.5 bg-amber-500 text-black rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-amber-600 transition-all shadow-md shadow-amber-900/20 active:scale-95 flex items-center justify-center gap-2">
             <ClipboardList className="w-4 h-4" /> {appLanguage === Language.ENGLISH ? "New Patient Intake" : "Input Pasien Baru"}
           </button>
            <div className="flex items-center justify-center gap-2 pt-1 pb-1">
              <div className={`w-1.5 h-1.5 rounded-full ${dbStatus === 'connected' ? 'bg-emerald-500' : dbStatus === 'testing' ? 'bg-amber-500 animate-pulse' : 'bg-red-500'}`} />
              <span className="text-[9px] text-zinc-500 uppercase tracking-[0.2em] font-bold">
                DB: {dbStatus === 'connected' ? 'ONLINE' : dbStatus === 'testing' ? 'SYNC' : 'OFFLINE'}
              </span>
            </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full bg-black overflow-hidden relative">
        {/* Top Header with Language Toggle */}
        <header className="p-4 bg-black/40 border-b border-amber-900/30 flex justify-between items-center backdrop-blur-md z-30">
           <div className="flex items-center gap-4">
             <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 bg-amber-950/30 rounded-lg text-amber-500"><Menu className="w-5 h-5" /></button>
             <div className="flex items-center gap-2 px-3 py-1 bg-amber-950/20 rounded-full border border-amber-900/30">
                <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-amber-600">
                  Secure Mode
                </span>
             </div>
           </div>
           
           <div className="flex items-center gap-2 md:gap-4">
              <button 
                onClick={() => window.location.reload()}
                className="p-2 bg-zinc-900 hover:bg-zinc-800 rounded-xl border border-zinc-800 transition-all active:scale-95 text-amber-500 shadow-sm"
                title="Sync Data"
              >
                <Zap className="w-4 h-4" />
              </button>
              
              <button 
                onClick={toggleLanguage}
                className="flex items-center gap-2 px-3 md:px-4 py-2 bg-zinc-900 hover:bg-zinc-800 rounded-xl border border-zinc-800 transition-all active:scale-95 group shadow-sm"
              >
                <Globe className="w-4 h-4 text-amber-500 group-hover:rotate-12 transition-transform" />
                <span className="text-[10px] md:text-xs font-black uppercase tracking-tighter text-amber-200">
                  {appLanguage === Language.ENGLISH ? "EN" : "ID"}
                </span>
              </button>
           </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-hide bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.08),transparent)] pb-20 md:pb-8">
          {activePanel === 'chat' && (
            <div className="max-w-4xl mx-auto space-y-6 pb-20">
              {/* API Key Warning */}
              {(() => {
                const hasActiveKey = settings && (settings.geminiApiKeys || []).some(k => !k.isExhausted && k.key.trim() !== "");
                const hasKeysButExhausted = settings && (settings.geminiApiKeys || []).length > 0 && !(settings.geminiApiKeys || []).some(k => !k.isExhausted);
                
                if (settings && !hasActiveKey && !process.env.GEMINI_API_KEY) {
                  return (
                    <div className={`border p-4 rounded-2xl flex items-center gap-4 shadow-sm animate-fade-in ${hasKeysButExhausted ? 'bg-amber-950/20 border-amber-900/30' : 'bg-rose-950/20 border-rose-900/30'}`}>
                      <div className={`p-2 rounded-xl ${hasKeysButExhausted ? 'bg-amber-900/30' : 'bg-rose-900/30'}`}>
                        <AlertCircle className={`w-5 h-5 ${hasKeysButExhausted ? 'text-amber-500' : 'text-rose-500'}`} />
                      </div>
                      <div className="flex-1">
                        <p className={`text-xs font-black uppercase tracking-tight ${hasKeysButExhausted ? 'text-amber-500' : 'text-rose-500'}`}>
                          {hasKeysButExhausted ? 'Semua API Key Terpakai (Exhausted)' : 'API Key Belum Dikonfigurasi'}
                        </p>
                        <p className={`text-[10px] font-bold uppercase tracking-widest leading-relaxed ${hasKeysButExhausted ? 'text-amber-600/60' : 'text-rose-600/60'}`}>
                          {hasKeysButExhausted 
                            ? 'Batas kuota harian tercapai. Silakan reset status kunci untuk mencoba lagi.' 
                            : 'Sistem tidak menemukan API Key Gemini yang aktif. Silakan tambahkan kunci di Master Control > System Settings.'}
                        </p>
                      </div>
                      {hasKeysButExhausted && (
                        <button 
                          onClick={handleResetKeys}
                          className="bg-amber-600 hover:bg-amber-700 text-black px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md shadow-amber-900/20 active:scale-95"
                        >
                          Reset Kunci
                        </button>
                      )}
                    </div>
                  );
                }
                return null;
              })()}
              
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                  <div className="max-w-[95%] md:max-w-[85%]">
                    <div className={`p-5 rounded-3xl text-sm leading-relaxed shadow-lg ${msg.role === 'user' ? 'bg-amber-600 text-black rounded-tr-none' : 'bg-zinc-900 border border-amber-900/20 text-amber-50 rounded-tl-none'}`}>
                      {msg.image && (
                        <div className="mb-3">
                          {msg.image.startsWith('data:image/') ? (
                            <img src={msg.image} alt="Uploaded" className="max-w-xs rounded-xl border border-white/5 shadow-md" />
                          ) : (
                            <div className="flex items-center gap-2 bg-white/5 p-3 rounded-xl border border-white/10 w-fit">
                              <Paperclip className="w-5 h-5" />
                              <span className="text-sm font-medium text-amber-200">Document Attached</span>
                            </div>
                          )}
                        </div>
                      )}
                      {msg.text}
                    </div>
                    {msg.tcmResult && (
                      <DiagnosisCard 
                        diagnosis={msg.tcmResult} 
                        isPregnant={false} 
                        onShowVisualizer={() => setIsVisualizerOpen(true)} 
                        patientContext={lastPatientForm} 
                      />
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-zinc-900 border border-amber-900/20 p-4 rounded-3xl rounded-tl-none flex items-center gap-3">
                    <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-widest">
                      {appLanguage === Language.ENGLISH ? "EXPERT IS ANALYZING..." : "PAKAR SEDANG MENGANALISIS..."}
                    </span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
          {activePanel === 'diagnosis' && (
            <ScoringAndPointsHub 
              analysis={cdssResults} 
              onAnalyzeRequest={() => setIsFormOpen(true)} 
              patientContext={lastPatientForm} 
              initialSyndromeId={selectedAtlasId}
            />
          )}
          {activePanel === 'atlas' && (
            <SyndromeAtlasWindow onSelectSyndrome={handleAtlasSelect} />
          )}
          {activePanel === 'wuxing' && (
            <div className="space-y-8 max-w-6xl mx-auto">
              <WuXingMasterPanel />
              
              <div className="flex justify-center pt-4">
                <button 
                  onClick={() => {
                    setActivePanel('acupuncture');
                    setShowAcupunctureRef(true);
                  }}
                  className="w-full max-w-2xl py-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-purple-900/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4 group overflow-hidden relative"
                >
                  <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12"></div>
                  <Zap className={`w-6 h-6 ${showAcupunctureRef ? 'animate-pulse text-amber-300' : ''}`} />
                  Eksplorasi Atlas Titik (Tung & TCM)
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
          {activePanel === 'wuxing-education' && <WuXingEducationPage />}
          {activePanel === 'acupuncture' && (
            <div className="max-w-6xl mx-auto animate-fade-in pb-20">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4 border-b border-amber-900/20 pb-6">
                <h2 className="text-2xl font-black text-amber-500 uppercase tracking-tighter flex items-center gap-3 italic">
                  <div className="p-3 bg-amber-950/30 rounded-2xl border border-amber-900/40 shadow-inner">
                    <Activity className="w-6 h-6 text-amber-500" />
                  </div>
                  {activeAcupunctureView === 'recommender' ? 'Professional Point Recommender' : 'Clinical Reference Atlas'}
                </h2>
                
                <div className="flex bg-zinc-900 p-1.5 rounded-2xl border border-amber-900/30 shadow-2xl self-stretch md:self-auto">
                  <button
                    onClick={() => setActiveAcupunctureView('recommender')}
                    className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      activeAcupunctureView === 'recommender'
                        ? 'bg-amber-600 text-black shadow-lg shadow-amber-900/20'
                        : 'text-amber-700 hover:text-amber-500'
                    }`}
                  >
                    Recommender
                  </button>
                  <button
                    onClick={() => setActiveAcupunctureView('reference')}
                    className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      activeAcupunctureView === 'reference'
                        ? 'bg-amber-600 text-black shadow-lg shadow-amber-900/20'
                        : 'text-amber-700 hover:text-amber-500'
                    }`}
                  >
                    Reference
                  </button>
                </div>
              </div>

              {activeAcupunctureView === 'recommender' ? (
                <AcupuncturePointRecommender />
              ) : (
                <AcupuncturePointsPanel />
              )}
            </div>
          )}
          {activePanel === 'archive' && (
            <PatientArchivePanel 
              onLoadPatient={(p) => { 
                setLastPatientForm(p);
                setCdssResults([{syndrome: p.diagnosis as any, score: 100, points: [], warnings: [], rationale: [p.diagnosis.explanation]}]); 
                setActivePanel('chat'); 
              }} 
            />
          )}
          {activePanel === 'invoice' && <InvoiceGeneratorPanel settings={settings} />}
          {activePanel === 'bmi' && <BMIKomplitPanel />}
        </main>

        {/* Mobile Bottom Navigation - Ergonomic for Android */}
        <div className="md:hidden fixed bottom-1 left-4 right-4 bg-black/90 backdrop-blur-xl border border-amber-900/40 px-6 py-3 flex justify-between items-center z-40 shadow-[0_4px_30px_rgba(0,0,0,0.8)] rounded-3xl">
          <button 
            onClick={() => setActivePanel('chat')} 
            className={`flex flex-col items-center gap-1 transition-all ${activePanel === 'chat' ? 'text-amber-500 scale-110' : 'text-amber-900/60'}`}
          >
            <MessageSquare className="w-6 h-6" />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">Expert</span>
          </button>
          <button 
            onClick={() => setActivePanel('acupuncture')} 
            className={`flex flex-col items-center gap-1 transition-all ${activePanel === 'acupuncture' ? 'text-amber-500 scale-110' : 'text-amber-900/60'}`}
          >
            <Zap className="w-6 h-6" />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">Acu Points</span>
          </button>
          <button 
            onClick={() => setActivePanel('patients')} 
            className={`flex flex-col items-center gap-1 transition-all ${activePanel === 'patients' ? 'text-amber-500 scale-110' : 'text-amber-900/60'}`}
          >
            <Users className="w-6 h-6" />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">Database</span>
          </button>
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="flex flex-col items-center gap-1 text-amber-900/60"
          >
            <Menu className="w-6 h-6" />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">More</span>
          </button>
        </div>

        {activePanel === 'chat' && (
          <div className="p-4 md:p-6 bg-black/60 backdrop-blur-2xl border-t border-amber-900/30 mb-16 md:mb-0">
            <div className="max-w-4xl mx-auto flex flex-col gap-3">
              {selectedFile && (
                <div className="relative flex items-center gap-3 p-3 bg-amber-950/20 rounded-xl border border-amber-900/40 shadow-sm w-fit pr-12">
                  <div className="w-12 h-12 rounded-lg bg-amber-950 flex items-center justify-center text-amber-500 border border-amber-900/30">
                    <Paperclip className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-amber-200 truncate max-w-[200px]">{selectedFile.name}</span>
                    <span className="text-[10px] text-amber-600 font-black uppercase tracking-widest">{selectedFile.type.split('/')[1] || 'File'}</span>
                  </div>
                  <button 
                    onClick={() => setSelectedFile(null)}
                    className="absolute top-1/2 -translate-y-1/2 right-3 bg-amber-950 text-amber-500 rounded-full p-1 hover:bg-amber-900 transition-colors shadow-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="flex gap-3">
                <input 
                  type="file" 
                  accept="image/*,application/pdf" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 bg-zinc-900 text-amber-500 rounded-2xl hover:bg-zinc-800 active:scale-95 transition-all border border-amber-900/20"
                  title="Upload Image or PDF"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <input 
                  value={inputText} 
                  onChange={e => setInputText(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleSendMessage()} 
                  placeholder={appLanguage === Language.ENGLISH ? "Expert clinical query..." : "Keluhan pasien atau pertanyaan klinis..."} 
                  className="flex-1 bg-zinc-900/50 border border-amber-900/30 rounded-2xl px-6 py-4 outline-none focus:border-amber-500 focus:bg-zinc-900 transition-all text-sm text-amber-50 shadow-inner placeholder:text-amber-900/40" 
                />
                <button 
                  onClick={() => handleSendMessage()} 
                  disabled={isLoading || (!inputText.trim() && !selectedFile)}
                  className="p-4 bg-amber-600 text-black rounded-2xl hover:bg-amber-500 active:scale-95 transition-all shadow-lg shadow-amber-900/40 disabled:opacity-30 disabled:grayscale font-black"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </ErrorBoundary>
  );
};

export default App;
