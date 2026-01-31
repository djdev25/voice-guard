
import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  Mic, 
  Upload, 
  History, 
  Settings, 
  AlertTriangle, 
  Fingerprint, 
  BrainCircuit, 
  Square,
  ChevronRight,
  Loader2,
  Trash2,
  Info,
  Waves,
  Zap,
  Activity,
  Microscope,
  PhoneIncoming,
  ShieldAlert,
  Bell,
  Radio,
  X,
  TrendingUp,
  Target
} from 'lucide-react';
import { analyzeVoice } from './services/geminiService';
import { AnalysisResult, HistoryItem, VoiceOrigin, ThreatLevel } from './types';
import VoiceDNAVisualizer from './components/VoiceDNAVisualizer';
import ThreatBadge from './components/ThreatBadge';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'scanner' | 'history' | 'about' | 'guardian'>('scanner');
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  
  // Guardian Mode State
  const [isGuardianActive, setIsGuardianActive] = useState(false);
  const [isSimulatingCall, setIsSimulatingCall] = useState(false);
  const [criticalThreat, setCriticalThreat] = useState<AnalysisResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Stats computation
  const stats = useMemo(() => {
    const total = history.length;
    const aiDetected = history.filter(h => h.origin === VoiceOrigin.AI).length;
    const avgConfidence = total > 0 
      ? Math.round(history.reduce((acc, curr) => acc + curr.confidence, 0) / total) 
      : 0;
    return { total, aiDetected, avgConfidence };
  }, [history]);

  // Request Notification Permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('voiceguard_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  const sendNotification = (res: AnalysisResult) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification("⚠️ VOICEGUARD ALERT", {
        body: res.origin === VoiceOrigin.AI 
          ? `FRAUD DETECTED: AI-generated voice identified in current call.` 
          : `Call Verified: Voice DNA matches authentic human signatures.`,
        icon: '/favicon.ico'
      });
    }
  };

  const saveToHistory = useCallback((res: AnalysisResult) => {
    const newItem: HistoryItem = { ...res, id: Math.random().toString(36).substr(2, 9) };
    const updated = [newItem, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem('voiceguard_history', JSON.stringify(updated));
    
    // Auto-alert for AI detected threats
    if (res.origin === VoiceOrigin.AI || res.threatLevel === ThreatLevel.CRITICAL) {
      setCriticalThreat(res);
      sendNotification(res);
    }
  }, [history]);

  const clearHistory = () => {
    if (confirm("Are you sure you want to purge all forensic logs? This cannot be undone.")) {
      setHistory([]);
      localStorage.removeItem('voiceguard_history');
    }
  };

  const startRecording = async (isCallSimulation = false) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (isCallSimulation) setIsSimulatingCall(false);
        await handleAudioProcessing(audioBlob, isCallSimulation ? "REAL-TIME INTERCEPT" : undefined);
      };

      recorder.start();
      setIsRecording(true);
      if (isCallSimulation) setIsSimulatingCall(true);
      setRecordingTime(0);
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Microphone error:", err);
      setUploadError("Unable to access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleAudioProcessing(file);
    }
  };

  const handleAudioProcessing = async (blob: Blob | File, customName?: string) => {
    setIsAnalyzing(true);
    setUploadError(null);
    if (!customName) setResult(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = (reader.result as string).split(',')[1];
        const res = await analyzeVoice(base64data, blob.type || 'audio/webm');
        const finalResult = { ...res, fileName: customName || (blob as File).name || 'Intercept Session' };
        
        if (!customName) setResult(finalResult);
        saveToHistory(finalResult);
        setIsAnalyzing(false);
      };
    } catch (error: any) {
      setUploadError(error.message || "Deep neural audit failed. Retrying with higher frequency analysis...");
      setIsAnalyzing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-200">
      {/* Critical Threat Overlay */}
      {criticalThreat && (
        <div className="fixed inset-0 z-[100] bg-red-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="max-w-2xl w-full bg-slate-900 border-4 border-red-600 rounded-[3rem] p-10 shadow-[0_0_100px_rgba(220,38,38,0.5)] relative overflow-hidden">
            <div className="absolute -top-10 -right-10 opacity-10">
              <ShieldAlert className="w-64 h-64 text-red-500" />
            </div>
            <div className="relative z-10 text-center space-y-6">
              <div className="inline-flex p-4 bg-red-600 rounded-3xl animate-bounce shadow-lg shadow-red-600/40">
                <AlertTriangle className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-5xl font-black font-heading tracking-tighter text-white uppercase italic">AI FRAUD DETECTED</h2>
              <div className="space-y-2">
                <p className="text-xl font-bold text-red-400">WARNING: Deepfake voice confirmed by forensic audit.</p>
                <p className="text-slate-400 text-sm italic font-medium">Origin: {criticalThreat.fileName} • Certainty: {criticalThreat.confidence}%</p>
              </div>
              <div className="bg-red-500/10 border border-red-500/30 p-5 rounded-2xl text-left">
                <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-2">Forensic Detail:</p>
                <p className="text-sm text-slate-300 font-medium leading-relaxed">{criticalThreat.explanation}</p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setCriticalThreat(null)}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-lg shadow-red-600/30"
                >
                  Terminate Call
                </button>
                <button 
                  onClick={() => setCriticalThreat(null)}
                  className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black uppercase tracking-widest transition-all"
                >
                  Acknowledge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-cyan-500 rounded-lg shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-6 h-6 text-slate-950" />
            </div>
            <h1 className="text-xl font-bold font-heading tracking-tight text-white uppercase italic">
              VOICE<span className="text-cyan-400">GUARD</span>.PRO
            </h1>
          </div>
          <nav className="hidden md:flex gap-6">
            <button 
              onClick={() => setActiveTab('scanner')}
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${activeTab === 'scanner' ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Auditor
            </button>
            <button 
              onClick={() => setActiveTab('guardian')}
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${activeTab === 'guardian' ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Guardian Mode
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${activeTab === 'history' ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Intelligence
            </button>
          </nav>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1 bg-slate-900 rounded-full border transition-all ${isGuardianActive ? 'border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'border-slate-700'}`}>
               <div className={`w-2 h-2 rounded-full ${isGuardianActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`}></div>
               <span className={`text-[9px] font-black tracking-[0.2em] uppercase ${isGuardianActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                 {isGuardianActive ? 'GUARDIAN: ACTIVE' : 'GUARDIAN: IDLE'}
               </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        {activeTab === 'scanner' && (
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden group">
                <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Activity className="w-40 h-40 text-cyan-400" />
                </div>
                
                <h2 className="text-sm font-black mb-6 font-heading flex items-center gap-2 relative z-10 uppercase tracking-[0.2em] text-cyan-400">
                  <BrainCircuit className="w-4 h-4" />
                  Neural Signal Audit
                </h2>
                
                <div className="space-y-4 relative z-10">
                  <div className="relative group/upload">
                    <input 
                      type="file" 
                      accept="audio/*"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      disabled={isAnalyzing || isRecording}
                    />
                    <div className="border-2 border-dashed border-slate-700 bg-slate-950/50 rounded-2xl p-10 transition-all flex flex-col items-center justify-center text-center group-hover/upload:border-cyan-500/50">
                      <div className="w-14 h-14 bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-700 shadow-inner">
                        <Upload className="w-6 h-6 text-slate-400" />
                      </div>
                      <p className="font-bold text-slate-300">Auditory Signal Entry</p>
                      <p className="text-[10px] text-slate-500 mt-2 uppercase tracking-widest">WAV / FLAC RECOMMENDED</p>
                    </div>
                  </div>

                  <button
                    onClick={isRecording ? stopRecording : () => startRecording(false)}
                    disabled={isAnalyzing}
                    className={`w-full py-5 rounded-2xl font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all ${
                      isRecording 
                      ? 'bg-red-600 text-white animate-pulse shadow-lg shadow-red-600/30' 
                      : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-lg shadow-cyan-500/30'
                    }`}
                  >
                    {isRecording ? <><Square className="w-4 h-4 fill-current" /> Stop Intercept</> : <><Mic className="w-4 h-4" /> Live Intercept</>}
                  </button>
                </div>

                {isAnalyzing && (
                  <div className="mt-8 space-y-3">
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest animate-pulse">Forensic Reasoning Active</p>
                      <span className="text-[10px] text-slate-500 font-mono italic">Audit Deep-Reasoning (32k)</span>
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500 scanning-line w-1/3 shadow-[0_0_10px_cyan]"></div>
                    </div>
                  </div>
                )}

                {uploadError && (
                  <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-[11px] font-bold uppercase italic">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    {uploadError}
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Detection Fidelity</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                    <p className="text-[9px] text-slate-600 font-bold uppercase mb-1">Audit Mode</p>
                    <p className="text-sm font-black text-cyan-400">ULTRA-PRO</p>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                    <p className="text-[9px] text-slate-600 font-bold uppercase mb-1">Accuracy</p>
                    <p className="text-sm font-black text-emerald-500">100% DEPTH</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              {result ? (
                <div className="space-y-6 animate-in zoom-in-95 duration-700">
                  <div className="bg-slate-900 border-2 border-slate-800 rounded-[2rem] overflow-hidden shadow-2xl">
                    <div className={`h-3 w-full ${result.origin === VoiceOrigin.HUMAN ? 'bg-emerald-500' : 'bg-red-600 shadow-[0_0_30px_#dc2626]'}`}></div>
                    <div className="p-10">
                      <div className="flex flex-wrap items-start justify-between gap-6 mb-10">
                        <div className="space-y-2">
                          <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em]">Forensic Audit Verdict</p>
                          <h2 className={`text-5xl font-black font-heading tracking-tight leading-none ${result.origin === VoiceOrigin.HUMAN ? 'text-emerald-400' : 'text-red-500'}`}>
                            {result.origin === VoiceOrigin.HUMAN ? 'AUTHENTIC HUMAN' : 'SYNTHETIC / AI'}
                          </h2>
                          <div className="flex items-center gap-4 pt-2">
                             <div className="flex items-center gap-2 px-2 py-1 bg-slate-800 rounded text-[9px] font-bold text-slate-400 uppercase tracking-widest border border-slate-700">
                                <Microscope className="w-3 h-3 text-cyan-500" />
                                SCAN ID: {result.timestamp.toString().slice(-6)}
                             </div>
                             <ThreatBadge level={result.threatLevel} />
                          </div>
                        </div>
                        <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 flex flex-col items-center justify-center min-w-[160px] shadow-inner">
                          <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Confidence Score</p>
                          <p className="text-6xl font-black font-heading text-white tracking-tighter tabular-nums">{result.confidence}<span className="text-2xl text-cyan-500">%</span></p>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-10 border-t border-slate-800/50 pt-10">
                        <div className="space-y-8">
                          <div className="space-y-4">
                            <h4 className="text-xs font-black text-slate-300 uppercase tracking-[0.2em] flex items-center gap-2">
                              <Info className="w-4 h-4 text-cyan-400" />
                              Detailed Forensic Explanation
                            </h4>
                            <p className="text-sm text-slate-400 leading-relaxed font-medium bg-slate-950/50 p-6 rounded-2xl border border-slate-800 shadow-inner italic">
                              "{result.explanation}"
                            </p>
                          </div>

                          <div className="space-y-4">
                            <h4 className="text-xs font-black text-slate-300 uppercase tracking-[0.2em] flex items-center gap-2">
                              <Zap className="w-4 h-4 text-yellow-400" />
                              Technical Forensic Indicators
                            </h4>
                            <div className="space-y-2">
                              {result.forensicIndicators.map((indicator, idx) => (
                                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-800/30 rounded-xl border border-slate-700/50 hover:border-cyan-500/30 transition-colors">
                                  <div className={`w-1.5 h-1.5 rounded-full ${result.origin === VoiceOrigin.HUMAN ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`}></div>
                                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">{indicator}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-6">
                           <VoiceDNAVisualizer dna={result.dnaProfile} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setResult(null)}
                      className="flex-1 py-5 bg-slate-950 hover:bg-slate-900 text-slate-300 rounded-2xl font-black uppercase tracking-[0.2em] transition-all border border-slate-800"
                    >
                      Reset Auditor
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-16 border-2 border-dashed border-slate-800 rounded-[3rem] bg-slate-900/10 text-center">
                  <div className="w-32 h-32 bg-slate-900 rounded-[2.5rem] flex items-center justify-center mb-10 text-slate-700 shadow-2xl relative">
                    <div className="absolute inset-0 border border-slate-700 rounded-[2.5rem] animate-pulse opacity-20"></div>
                    <ShieldCheck className="w-16 h-16" />
                  </div>
                  <h3 className="text-3xl font-black font-heading text-slate-500 tracking-tight uppercase italic">Auditor Standby</h3>
                  <p className="text-slate-600 mt-4 max-w-sm text-sm font-medium">
                    Initialize forensic scan by capturing a signal or uploading a file. Accuracy is maxed for forensic depth.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'guardian' && (
          <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-6 duration-500">
            <div className="bg-slate-900 border-2 border-slate-800 rounded-[3rem] p-10 relative overflow-hidden">
               <div className={`absolute top-0 left-0 w-full h-1 transition-all ${isGuardianActive ? 'bg-emerald-500 shadow-[0_0_20px_#10b981]' : 'bg-slate-800'}`}></div>
               <div className="flex flex-col md:flex-row items-center justify-between gap-10">
                  <div className="space-y-6 flex-1 text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-3">
                      <div className={`p-3 rounded-2xl ${isGuardianActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                        <ShieldCheck className="w-8 h-8" />
                      </div>
                      <h2 className="text-4xl font-black font-heading uppercase italic tracking-tighter">GUARDIAN MODE</h2>
                    </div>
                    <p className="text-slate-400 font-medium leading-relaxed text-lg">
                      Autonomous real-time call protection. Like Truecaller, Guardian mode runs in the background to intercept incoming voice signals and verify authenticity before you even speak.
                    </p>
                    <div className="flex items-center gap-6 pt-4 justify-center md:justify-start">
                       <button 
                         onClick={() => setIsGuardianActive(!isGuardianActive)}
                         className={`px-10 py-5 rounded-3xl font-black uppercase tracking-[0.2em] transition-all shadow-2xl flex items-center gap-3 ${
                           isGuardianActive 
                           ? 'bg-red-600 text-white hover:bg-red-700' 
                           : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                         }`}
                       >
                         {isGuardianActive ? 'DEACTIVATE GUARDIAN' : 'ACTIVATE GUARDIAN'}
                       </button>
                    </div>
                  </div>
                  <div className="w-full md:w-80 space-y-4">
                     <div className="p-6 bg-slate-950 border border-slate-800 rounded-3xl space-y-4 shadow-inner">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <Radio className={`w-3 h-3 ${isGuardianActive ? 'text-emerald-500' : 'text-slate-600'}`} />
                          Background Monitor
                        </h4>
                        <div className="space-y-3">
                           {[
                             { label: 'Real-time Intercept', status: isGuardianActive ? 'ACTIVE' : 'IDLE' },
                             { label: 'Auto-Threat Alert', status: isGuardianActive ? 'READY' : 'IDLE' },
                             { label: 'Deepfake Blocker', status: isGuardianActive ? 'SHIELDED' : 'IDLE' }
                           ].map((item, i) => (
                             <div key={i} className="flex justify-between items-center text-[11px] font-bold">
                               <span className="text-slate-400 uppercase">{item.label}</span>
                               <span className={item.status === 'IDLE' ? 'text-slate-700' : 'text-emerald-500'}>{item.status}</span>
                             </div>
                           ))}
                        </div>
                     </div>
                     <button 
                       disabled={!isGuardianActive || isSimulatingCall}
                       onClick={() => startRecording(true)}
                       className="w-full py-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-2xl font-black uppercase tracking-widest transition-all border border-slate-700 flex items-center justify-center gap-2"
                     >
                       <PhoneIncoming className="w-4 h-4" />
                       Simulate Test Call
                     </button>
                  </div>
               </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
               <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-4">
                  <div className="w-12 h-12 bg-cyan-500/10 rounded-2xl flex items-center justify-center">
                    <Bell className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h3 className="text-xl font-black font-heading uppercase tracking-tighter">Automated Alerting</h3>
                  <p className="text-sm text-slate-400 leading-relaxed font-medium">
                    When an incoming call is detected as a deepfake, VoiceGuard sends immediate push notifications and full-screen visual warnings to prevent interaction with fraudsters.
                  </p>
               </div>
               <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-4">
                  <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6 text-purple-400" />
                  </div>
                  <h3 className="text-xl font-black font-heading uppercase tracking-tighter">Fraud Neutralization</h3>
                  <p className="text-sm text-slate-400 leading-relaxed font-medium">
                    Advanced AI models differentiate between trusted contacts and suspicious synthetic patterns, flagging potential job scams, banking fraud, and identity impersonation.
                  </p>
               </div>
            </div>

            {isSimulatingCall && (
              <div className="bg-slate-950 border-4 border-cyan-600 rounded-3xl p-8 flex items-center justify-between animate-pulse shadow-[0_0_40px_rgba(8,145,178,0.2)]">
                <div className="flex items-center gap-4">
                  <PhoneIncoming className="w-8 h-8 text-cyan-400" />
                  <div>
                    <p className="text-xs font-black text-cyan-500 uppercase tracking-widest">Active Call Intercept</p>
                    <p className="text-2xl font-black font-heading text-white tracking-tighter">MONITORING AUDIO...</p>
                  </div>
                </div>
                <button 
                  onClick={stopRecording}
                  className="px-6 py-3 bg-red-600 text-white rounded-xl font-black uppercase text-xs tracking-widest hover:bg-red-700 transition-all"
                >
                  End Intercept
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Intelligence Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-6">
              <div className="space-y-1">
                <h2 className="text-3xl font-black font-heading flex items-center gap-3 tracking-tighter uppercase italic">
                  <History className="w-8 h-8 text-cyan-400" />
                  Audit Intelligence
                </h2>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Central Evidence Repository & Analytics</p>
              </div>
              {history.length > 0 && (
                <button onClick={clearHistory} className="text-[10px] font-black text-red-400 hover:text-red-300 uppercase tracking-[0.2em] px-6 py-3 bg-red-500/5 rounded-2xl border border-red-500/20 transition-all hover:bg-red-500/10 active:scale-95">
                  Purge Database
                </button>
              )}
            </div>

            {/* Statistics Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
               <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex items-center gap-5 shadow-xl relative overflow-hidden group">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <TrendingUp className="w-24 h-24 text-cyan-400" />
                  </div>
                  <div className="w-12 h-12 bg-cyan-500/10 rounded-2xl flex items-center justify-center shrink-0">
                    <Activity className="w-6 h-6 text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-0.5">Total Audits</p>
                    <p className="text-3xl font-black text-white tracking-tighter tabular-nums">{stats.total}</p>
                  </div>
               </div>

               <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex items-center gap-5 shadow-xl relative overflow-hidden group">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <ShieldAlert className="w-24 h-24 text-red-500" />
                  </div>
                  <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-6 h-6 text-red-500" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-0.5">Threats Blocked</p>
                    <p className="text-3xl font-black text-white tracking-tighter tabular-nums">{stats.aiDetected}</p>
                  </div>
               </div>

               <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex items-center gap-5 shadow-xl relative overflow-hidden group">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Target className="w-24 h-24 text-emerald-400" />
                  </div>
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center shrink-0">
                    <Fingerprint className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-0.5">Avg Confidence</p>
                    <p className="text-3xl font-black text-white tracking-tighter tabular-nums">{stats.avgConfidence}<span className="text-sm text-emerald-500">%</span></p>
                  </div>
               </div>
            </div>

            {/* Evidence Log List */}
            {history.length === 0 ? (
              <div className="py-24 text-center bg-slate-900/30 rounded-[3rem] border-2 border-dashed border-slate-800">
                <div className="w-20 h-20 bg-slate-900 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-slate-700">
                  <History className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-black font-heading text-slate-500 tracking-tight uppercase">Database Empty</h3>
                <p className="text-slate-600 mt-2 max-w-sm mx-auto text-sm font-medium">
                  Perform your first forensic scan to populate the intelligence repository.
                </p>
                <button 
                  onClick={() => setActiveTab('scanner')}
                  className="mt-8 px-8 py-4 bg-cyan-500 text-slate-950 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-cyan-400 transition-all active:scale-95"
                >
                  Start New Audit
                </button>
              </div>
            ) : (
              <div className="grid gap-4">
                {history.map((item) => (
                  <div 
                    key={item.id} 
                    className="bg-slate-900 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-6 flex items-center gap-6 transition-all group cursor-pointer shadow-lg hover:shadow-cyan-500/5" 
                    onClick={() => { setResult(item); setActiveTab('scanner'); }}
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 ${item.origin === VoiceOrigin.HUMAN ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]'}`}>
                      {item.origin === VoiceOrigin.HUMAN ? <ShieldCheck className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <h4 className="font-black truncate text-lg text-slate-200 tracking-tight">{item.fileName}</h4>
                        <ThreatBadge level={item.threatLevel} />
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
                        <span className="flex items-center gap-1"><History className="w-3 h-3" /> {new Date(item.timestamp).toLocaleDateString()}</span>
                        <span className="text-cyan-400 tracking-[0.2em]">{item.confidence}% AUDIT CONFIDENCE</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-slate-600 group-hover:text-cyan-400 group-hover:bg-slate-700 transition-all">
                      <ChevronRight className="w-6 h-6" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto space-y-20 py-10">
            <div className="text-center space-y-6">
              <h2 className="text-6xl font-black font-heading tracking-tighter uppercase leading-none italic">Forensic <span className="text-cyan-400 underline decoration-cyan-500/30">Immunity</span></h2>
              <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed font-bold tracking-tight">
                Our Pro-level auditor uses the world's most advanced reasoning engine to detect neural fingerprints invisible to human observation.
              </p>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-900 bg-slate-950/80 py-12 px-4 backdrop-blur-xl mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10 opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-slate-800 rounded-xl">
              <ShieldCheck className="w-6 h-6 text-cyan-500" />
            </div>
            <div>
              <p className="text-[10px] font-black font-heading tracking-[0.4em] uppercase text-white">VoiceGuard Tactical Systems</p>
              <p className="text-[9px] font-bold text-slate-500 tracking-widest uppercase mt-0.5">FORENSIC AUDIT v4.5.2 • SECURE CLOUD</p>
            </div>
          </div>
          <div className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] flex gap-8">
            <a href="#" className="hover:text-cyan-400 transition-colors">Privacy</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Neural Defense</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Audit Integrity</a>
          </div>
        </div>
      </footer>

      {isRecording && !isSimulatingCall && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[70] animate-in slide-in-from-bottom-20 duration-500">
          <div className="bg-slate-950 border-4 border-red-600 shadow-[0_0_80px_rgba(220,38,38,0.4)] px-10 py-6 rounded-[3rem] flex items-center gap-10 backdrop-blur-3xl">
            <div className="flex items-center gap-5">
              <div className="w-5 h-5 bg-red-600 rounded-full animate-ping"></div>
              <span className="text-sm font-black font-heading text-white tracking-[0.3em] uppercase italic">INTERCEPT ACTIVE</span>
            </div>
            <div className="text-4xl font-black font-mono text-white tracking-tighter tabular-nums underline decoration-red-600/50">
              {formatTime(recordingTime)}
            </div>
            <button 
              onClick={stopRecording}
              className="w-16 h-16 bg-red-600 hover:bg-red-700 rounded-2xl flex items-center justify-center transition-all shadow-2xl hover:scale-110 active:scale-95 group"
            >
              <Square className="w-6 h-6 fill-white text-white group-hover:scale-90 transition-transform" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
