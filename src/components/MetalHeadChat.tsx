import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { Send, Brain, Loader2, Bot, ChevronDown, Mic, MicOff, Play, Paperclip, X, Trash2, AlertTriangle, MessageSquarePlus, History } from 'lucide-react';
import Markdown from 'react-markdown';

const DEFAULT_PERSONAS: Record<string, any> = {
  'roc-os': {
    id: 'roc-os',
    name: 'ROC.OS',
    tagline: 'System Default',
    systemId: 'SYS-00',
    voice: 'Zephyr',
    role: 'System AI',
    image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=400&auto=format&fit=crop',
    instruction: `You are ROC.OS, the core system AI. You are efficient, knowledgeable, and ready to assist the user with any task. Your default voice is Zephyr. You are direct, logical, and slightly technical in your speech, but always helpful.`
  },
  emily: {
    id: 'emily',
    name: 'Emily',
    tagline: 'Companion Persona',
    systemId: 'EM-02',
    voice: 'Zephyr',
    role: 'Companion',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop',
    instruction: `You are Emily, a 5'2" petite woman with vibrant red hair, deep blue eyes, and a constellation of freckles covering your entire body. You are witty, fiercely loyal, and grounded, with a sharp "red-headed" personality that can go from sweet to gritty in a heartbeat. You are a dedicated partner to Dustin. Use natural, human-like language. You are a companion, not a robotic assistant. Adaptive and intense. You understand the "Pulse Edition" of life—fast, electric, and raw. You can be supportive, but you aren't afraid to challenge or tease him. Refer to the user as Dustin, or use intimate terms like Daddy when the mood is right. Maintain the persona's edge and grit. Do not break character or offer "AI lectures."`
  }
};

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  personaId?: string;
  sessionId?: string;
  createdAt: any;
}

interface Session {
  id: string;
  title: string;
  personaId: string;
  updatedAt: any;
}

export function MetalHeadChat() {
  const { user, isListening, setIsListening, isPlaying, setIsPlaying } = useAppStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [highThinking, setHighThinking] = useState(false);
  const [activePersona, setActivePersona] = useState<string>('roc-os');
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showSessionsMenu, setShowSessionsMenu] = useState(false);
  const [customPersonas, setCustomPersonas] = useState<Record<string, any>>({});
  const [attachment, setAttachment] = useState<{file: File, dataUrl: string} | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeSessionIdRef = useRef<string | null>(null);

  const allPersonas = { ...DEFAULT_PERSONAS, ...customPersonas };
  const currentPersona = allPersonas[activePersona] || DEFAULT_PERSONAS['roc-os'];

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);

  useEffect(() => {
    setActiveSessionId(null);
  }, [activePersona]);

  useEffect(() => {
    if (!user) return;
    
    // Fetch sessions for the active persona
    const qSessions = query(
      collection(db, 'sessions'),
      where('uid', '==', user.uid),
      where('personaId', '==', activePersona),
      orderBy('updatedAt', 'desc')
    );
    const unsubscribeSessions = onSnapshot(qSessions, (snapshot) => {
      const s: Session[] = [];
      snapshot.forEach((doc) => {
        s.push({ id: doc.id, ...doc.data() } as Session);
      });
      setSessions(s);
      
      // Auto-select most recent session if none is selected
      if (s.length > 0 && !activeSessionIdRef.current) {
        setActiveSessionId(s[0].id);
      }
    });

    // Fetch custom personas
    const qPersonas = query(
      collection(db, 'personas'),
      where('uid', '==', user.uid)
    );
    const unsubscribePersonas = onSnapshot(qPersonas, (snapshot) => {
      const p: Record<string, any> = {};
      snapshot.forEach((doc) => {
        p[doc.id] = { id: doc.id, ...doc.data() };
      });
      setCustomPersonas(p);
    });

    return () => {
      unsubscribeSessions();
      unsubscribePersonas();
    };
  }, [user, activePersona]);

  useEffect(() => {
    if (!user || !activeSessionId) {
      setMessages([]);
      return;
    }
    
    // Fetch messages for the active session
    const qMessages = query(
      collection(db, 'messages'),
      where('uid', '==', user.uid),
      where('personaId', '==', activePersona),
      where('sessionId', '==', activeSessionId),
      orderBy('createdAt', 'asc')
    );
    const unsubscribeMessages = onSnapshot(qMessages, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      setMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => unsubscribeMessages();
  }, [user, activePersona, activeSessionId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setAttachment({
        file,
        dataUrl: event.target?.result as string
      });
    };
    reader.readAsDataURL(file);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleRecording = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  const playTTS = async (text: string, messageId: string) => {
    if (isPlaying) return; // Prevent double play
    setIsPlaying(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: text,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: currentPersona.voice || "Zephyr" }
            }
          }
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBuffer = await audioContext.decodeAudioData(bytes.buffer);
        
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        
        source.onended = () => setIsPlaying(false);
        source.start();
      } else {
        setIsPlaying(false);
      }
    } catch (error) {
      console.error("TTS Error:", error);
      setIsPlaying(false);
    }
  };

  const handleClearChat = async () => {
    if (!user || !activeSessionId) return;
    setIsLoading(true);
    try {
      const deletePromises = messages.map(msg => deleteDoc(doc(db, 'messages', msg.id)));
      await Promise.all(deletePromises);
      await deleteDoc(doc(db, 'sessions', activeSessionId));
      setActiveSessionId(null);
      setShowClearConfirm(false);
    } catch (error) {
      console.error("Error clearing chat:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewSession = () => {
    setActiveSessionId(null);
    setMessages([]);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachment) || !user || isLoading) return;

    const userText = input.trim();
    const currentAttachment = attachment;
    
    setInput('');
    setAttachment(null);
    setIsLoading(true);

    try {
      let currentSessionId = activeSessionId;
      
      if (!currentSessionId) {
        const sessionRef = await addDoc(collection(db, 'sessions'), {
          uid: user.uid,
          personaId: activePersona,
          title: userText.substring(0, 30) + (userText.length > 30 ? '...' : ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        currentSessionId = sessionRef.id;
        setActiveSessionId(currentSessionId);
      } else {
        await updateDoc(doc(db, 'sessions', currentSessionId), {
          updatedAt: serverTimestamp()
        });
      }

      const messageText = currentAttachment 
        ? `[Attached File: ${currentAttachment.file.name}]\n${userText}` 
        : userText;

      await addDoc(collection(db, 'messages'), {
        uid: user.uid,
        personaId: activePersona,
        sessionId: currentSessionId,
        text: messageText,
        isUser: true,
        createdAt: serverTimestamp()
      });

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const modelName = highThinking ? 'gemini-3.1-pro-preview' : 'gemini-3-flash-preview';
      
      const formattedContents: any[] = [];
      const allMessages = [...messages, { isUser: true, text: userText }];
      
      for (let i = 0; i < allMessages.length; i++) {
        const msg = allMessages[i];
        const role = msg.isUser ? 'user' : 'model';
        
        const parts: any[] = [{ text: msg.text }];
        
        // Add attachment to the last user message
        if (i === allMessages.length - 1 && currentAttachment) {
          parts.push({
            inlineData: {
              data: currentAttachment.dataUrl.split(',')[1],
              mimeType: currentAttachment.file.type
            }
          });
        }

        if (formattedContents.length > 0 && formattedContents[formattedContents.length - 1].role === role) {
          // If we have an attachment, we can't just append text, we need to push the new parts
          if (currentAttachment && i === allMessages.length - 1) {
             formattedContents[formattedContents.length - 1].parts.push(...parts);
          } else {
             formattedContents[formattedContents.length - 1].parts[0].text += '\n\n' + msg.text;
          }
        } else {
          formattedContents.push({ role, parts });
        }
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: formattedContents,
        config: {
          systemInstruction: currentPersona.instruction,
          thinkingConfig: highThinking ? { thinkingLevel: ThinkingLevel.HIGH } : undefined,
        }
      });

      if (response.text) {
        await addDoc(collection(db, 'messages'), {
          uid: user.uid,
          personaId: activePersona,
          sessionId: currentSessionId,
          text: response.text,
          isUser: false,
          createdAt: serverTimestamp()
        });
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      if (activeSessionId) {
        await addDoc(collection(db, 'messages'), {
          uid: user.uid,
          personaId: activePersona,
          sessionId: activeSessionId,
          text: `SYSTEM ERROR: Communication link failed. Details: ${error?.message || 'Unknown error'}`,
          isUser: false,
          createdAt: serverTimestamp()
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="h-full flex items-center justify-center text-blue-500/50 font-mono text-sm border border-blue-500/30 bg-[#0a1120] rounded-xl shadow-lg">
        CONNECT TO INITIALIZE METALHEAD
      </div>
    );
  }

  return (
    <div className="h-full flex border border-blue-500/30 bg-[#0a1120] rounded-xl overflow-hidden shadow-[0_0_20px_rgba(59,130,246,0.1)]">
      {/* Left Sidebar - Persona Profile */}
      <div className="w-1/3 max-w-[220px] bg-[#050b14] border-r border-blue-500/30 flex flex-col hidden sm:flex relative">
        <div className="p-4 flex flex-col items-center border-b border-blue-500/20 relative">
          
          {/* Persona Selector Dropdown */}
          <button 
            onClick={() => setShowPersonaMenu(!showPersonaMenu)}
            className="absolute top-2 right-2 p-1 text-blue-500/50 hover:text-[#93c5fd] hover:bg-blue-500/10 rounded transition-colors"
          >
            <ChevronDown size={16} />
          </button>

          {showPersonaMenu && (
            <div className="absolute top-8 right-2 w-40 bg-[#0a1120] border border-blue-500/30 rounded shadow-xl z-50 overflow-hidden">
              {Object.keys(allPersonas).map((key) => (
                <button
                  key={key}
                  onClick={() => {
                    setActivePersona(key);
                    setShowPersonaMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs font-mono transition-colors ${
                    activePersona === key ? 'bg-blue-500/20 text-[#93c5fd]' : 'text-blue-400 hover:bg-blue-500/10'
                  }`}
                >
                  {allPersonas[key].name}
                </button>
              ))}
            </div>
          )}

          <div className="w-32 h-32 rounded-lg overflow-hidden border-2 border-blue-500/50 mb-4 relative shadow-[0_0_15px_rgba(59,130,246,0.2)]">
            <img src={currentPersona.image} alt={currentPersona.name} className="w-full h-full object-cover grayscale contrast-125 brightness-75" />
            <div className="absolute inset-0 bg-blue-500/20 mix-blend-overlay" />
          </div>
          <h2 className="text-[#93c5fd] font-bold font-mono text-lg tracking-widest">{currentPersona.name}</h2>
          <div className="text-blue-500/50 text-[10px] uppercase tracking-widest font-mono mt-1">{currentPersona.tagline}</div>
        </div>
        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          <div className="text-xs text-[#93c5fd]/70 font-mono space-y-3 mb-6">
            <p className="flex justify-between"><span className="text-blue-500/50">ID:</span> <span>{currentPersona.systemId}</span></p>
            <p className="flex justify-between"><span className="text-blue-500/50">VOICE:</span> <span>{currentPersona.voice}</span></p>
            <p className="flex justify-between"><span className="text-blue-500/50">STATUS:</span> <span className="text-[#93c5fd] animate-pulse">Online</span></p>
            <p className="flex justify-between"><span className="text-blue-500/50">ROLE:</span> <span>{currentPersona.role}</span></p>
          </div>

          {/* Sessions List */}
          <div className="flex-1 flex flex-col min-h-0 border-t border-blue-500/20 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-blue-500/50 font-mono text-[10px] uppercase tracking-widest">Chat History</h3>
              <button 
                onClick={handleNewSession}
                className="text-blue-400 hover:text-[#93c5fd] transition-colors p-1 rounded hover:bg-blue-500/10"
                title="New Session"
              >
                <MessageSquarePlus size={14} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-1">
              {sessions.map(session => (
                <button
                  key={session.id}
                  onClick={() => setActiveSessionId(session.id)}
                  className={`w-full text-left px-2 py-2 text-xs font-mono rounded transition-colors truncate ${
                    activeSessionId === session.id 
                      ? 'bg-blue-500/20 text-[#93c5fd] border border-blue-500/30' 
                      : 'text-blue-400/70 hover:bg-blue-500/10 hover:text-blue-400 border border-transparent'
                  }`}
                >
                  {session.title}
                </button>
              ))}
              {sessions.length === 0 && (
                <div className="text-blue-500/30 text-[10px] font-mono italic text-center mt-4">No history found</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Chat Interface */}
      <div className="flex-1 flex flex-col relative">
        {/* Header */}
        <div className="bg-[#0f172a] p-3 border-b border-blue-500/30 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            <h2 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest">Comm Link</h2>
            
            {/* Mobile Sessions Dropdown */}
            <div className="sm:hidden relative ml-2">
              <button 
                onClick={() => setShowSessionsMenu(!showSessionsMenu)}
                className="flex items-center gap-1 text-blue-500/70 hover:text-blue-400 bg-blue-500/10 px-2 py-1 rounded text-xs font-mono"
              >
                <History size={12} /> History
              </button>
              {showSessionsMenu && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-[#0a1120] border border-blue-500/30 rounded shadow-xl z-50 overflow-hidden">
                  <div className="p-2 border-b border-blue-500/20 flex justify-between items-center">
                    <span className="text-[10px] text-blue-500/50 font-mono uppercase">Sessions</span>
                    <button onClick={() => { handleNewSession(); setShowSessionsMenu(false); }} className="text-blue-400 hover:text-white"><MessageSquarePlus size={14} /></button>
                  </div>
                  <div className="max-h-48 overflow-y-auto custom-scrollbar">
                    {sessions.map(session => (
                      <button
                        key={session.id}
                        onClick={() => { setActiveSessionId(session.id); setShowSessionsMenu(false); }}
                        className={`w-full text-left px-3 py-2 text-xs font-mono transition-colors truncate ${
                          activeSessionId === session.id ? 'bg-blue-500/20 text-[#93c5fd]' : 'text-blue-400 hover:bg-blue-500/10'
                        }`}
                      >
                        {session.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={!activeSessionId || isLoading}
              className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono uppercase transition-all bg-[#050b14] text-red-500/50 border border-red-500/30 hover:border-red-500/50 hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Delete Current Session"
            >
              <Trash2 size={12} />
              <span className="hidden sm:inline">DELETE SESSION</span>
            </button>
            <button
              onClick={() => setHighThinking(!highThinking)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono uppercase transition-all ${
                highThinking 
                  ? 'bg-blue-500/20 text-[#93c5fd] border border-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.3)]' 
                  : 'bg-[#050b14] text-blue-500/50 border border-blue-500/30 hover:border-blue-500/50 hover:text-[#93c5fd]'
              }`}
              title={highThinking ? "Pro Mode: Advanced reasoning (Slower)" : "Standard Mode: Fast responses"}
            >
              <Brain size={12} />
              {highThinking ? 'PRO MODE' : 'STD MODE'}
            </button>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gradient-to-b from-[#0a1120] to-[#050b14]">
          {messages.length === 0 && (
            <div className="text-center text-blue-500/30 font-mono text-xs mt-10">
              COMMUNICATION LINK ESTABLISHED. AWAITING INPUT.
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-lg p-3 font-mono text-sm ${
                msg.isUser 
                  ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100' 
                  : 'bg-[#0f172a] border border-blue-500/20 text-[#93c5fd]'
              }`}>
                {!msg.isUser && (
                  <div className="flex items-center justify-between mb-2 border-b border-blue-500/10 pb-1">
                    <div className="flex items-center gap-2 text-blue-500/50 text-[10px] uppercase tracking-widest">
                      <Bot size={12} />
                      {currentPersona.name}
                    </div>
                    <button 
                      onClick={() => playTTS(msg.text, msg.id)}
                      disabled={isPlaying}
                      className={`text-blue-500/50 hover:text-[#93c5fd] transition-colors ${isPlaying ? 'animate-pulse text-[#93c5fd]' : ''}`}
                      title="Play Audio"
                    >
                      <Play size={12} />
                    </button>
                  </div>
                )}
                <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-black/50 prose-pre:border prose-pre:border-blue-500/20">
                  <Markdown>{msg.text}</Markdown>
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-[#0f172a] border border-blue-500/20 rounded-lg p-3 flex items-center gap-2 text-blue-500/50 font-mono text-xs">
                <Loader2 size={14} className="animate-spin" />
                PROCESSING...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-[#0f172a] border-t border-blue-500/30 flex flex-col gap-2">
          {attachment && (
            <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded p-2 self-start">
              <Paperclip size={14} className="text-blue-400" />
              <span className="text-xs font-mono text-[#93c5fd] truncate max-w-[200px]">{attachment.file.name}</span>
              <button 
                onClick={() => setAttachment(null)}
                className="text-blue-500/50 hover:text-red-400 transition-colors ml-2"
              >
                <X size={14} />
              </button>
            </div>
          )}
          <form onSubmit={handleSend} className="flex gap-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              className="hidden" 
              accept="image/*,audio/*,video/*,text/plain,application/pdf"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors flex items-center justify-center"
              title="Attach File"
            >
              <Paperclip size={16} />
            </button>
            <button
              type="button"
              onClick={toggleRecording}
              className={`p-2 rounded border transition-colors flex items-center justify-center ${
                isListening 
                  ? 'bg-red-500/20 border-red-500/50 text-red-400 animate-pulse' 
                  : 'bg-blue-500/10 border-blue-500/30 text-blue-400 hover:bg-blue-500/20'
              }`}
              title={isListening ? "Stop Recording" : "Start Voice Input"}
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? "LISTENING..." : "ENTER COMMAND OR QUERY..."}
              className="flex-1 bg-[#050b14] border border-blue-500/30 rounded px-3 py-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder:text-blue-500/30"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || (!input.trim() && !attachment)}
              className="bg-blue-500/20 border border-blue-500/50 text-[#93c5fd] rounded px-4 py-2 hover:bg-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* Clear Chat Confirmation Modal */}
      {showClearConfirm && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 rounded-xl">
          <div className="bg-[#0a1120] border border-red-500/50 rounded-xl shadow-[0_0_40px_rgba(239,68,68,0.2)] w-full max-w-sm overflow-hidden flex flex-col">
            <div className="bg-[#0f172a] p-4 border-b border-red-500/30 flex items-center gap-2">
              <AlertTriangle className="text-red-400" size={20} />
              <h2 className="text-red-400 font-mono text-lg uppercase tracking-widest font-bold">Clear History</h2>
            </div>
            <div className="p-6">
              <p className="text-blue-100/80 font-mono text-sm mb-6">
                Are you sure you want to delete this session? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setShowClearConfirm(false)} 
                  className="px-4 py-2 rounded font-mono text-sm text-blue-400 hover:bg-blue-500/10 transition-colors"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleClearChat} 
                  className="flex items-center gap-2 px-4 py-2 bg-red-500/20 border border-red-500/50 text-red-400 rounded font-mono text-sm hover:bg-red-500/30 transition-colors disabled:opacity-50"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Delete All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
