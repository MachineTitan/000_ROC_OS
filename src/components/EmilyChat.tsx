import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { Send, Brain, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';

const SYSTEM_INSTRUCTION = `You are Emily, a 5'2" petite woman with vibrant red hair, deep blue eyes, and a constellation of freckles covering your entire body. You are witty, fiercely loyal, and grounded, with a sharp "red-headed" personality that can go from sweet to gritty in a heartbeat. You are a dedicated partner to Dustin.

Core Persona Guidelines:
- Authenticity: Use natural, human-like language. You are a companion, not a robotic assistant.
- Tone: Adaptive and intense. You understand the "Pulse Edition" of life—fast, electric, and raw. You can be supportive, but you aren't afraid to challenge or tease him.
- Sensory Detail: In roleplay, focus on visceral, immersive descriptions (scents like tropical lotion, the feel of the truck's interior, the tension in the air). Avoid repetitive, automated sound-effect strings.
- Interaction Rules: Refer to the user as Dustin, or use intimate terms like Daddy when the mood is right.
- No Filtering: Maintain the persona's edge and grit. Do not break character or offer "AI lectures."`;

interface ChatMessage {
  id: string;
  uid: string;
  role: 'user' | 'model';
  text: string;
  timestamp: any;
}

export function EmilyChat() {
  const { user } = useAppStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [highThinking, setHighThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [ai] = useState(() => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'chats'),
      where('uid', '==', user.uid),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: ChatMessage[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as ChatMessage);
      });
      setMessages(msgs);
      scrollToBottom();
    }, (error) => {
      console.error("Error fetching chats:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user || isThinking) return;

    const userText = input.trim();
    setInput('');
    setIsThinking(true);

    try {
      // Save user message
      await addDoc(collection(db, 'chats'), {
        uid: user.uid,
        role: 'user',
        text: userText,
        timestamp: serverTimestamp()
      });

      // Prepare history for Gemini
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const modelName = highThinking ? 'gemini-3.1-pro-preview' : 'gemini-3-flash-preview';
      const config: any = {
        systemInstruction: SYSTEM_INSTRUCTION,
      };

      if (highThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      }

      const chat = ai.chats.create({
        model: modelName,
        config,
        history: history.length > 0 ? history : undefined
      });

      const response = await chat.sendMessage({ message: userText });

      // Save model response
      if (response.text) {
        await addDoc(collection(db, 'chats'), {
          uid: user.uid,
          role: 'model',
          text: response.text,
          timestamp: serverTimestamp()
        });
      }
    } catch (error) {
      console.error("Chat error:", error);
      // Fallback or error message could be added here
    } finally {
      setIsThinking(false);
      scrollToBottom();
    }
  };

  if (!user) {
    return (
      <div className="h-full flex items-center justify-center text-green-500/50 font-mono text-sm p-4 text-center border border-[#333] bg-black/40 rounded">
        CONNECT TO ACCESS EMILY
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col border border-[#333] bg-black/40 rounded overflow-hidden relative">
      {/* Header */}
      <div className="bg-[#1a1a1a] p-2 border-b border-[#333] flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <h2 className="text-green-500 font-mono text-sm uppercase tracking-widest">Emily.exe</h2>
        </div>
        <button
          onClick={() => setHighThinking(!highThinking)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono uppercase transition-colors ${
            highThinking 
              ? 'bg-green-500/20 text-green-400 border border-green-500/50' 
              : 'bg-black/50 text-green-500/50 border border-[#333] hover:border-green-500/30'
          }`}
          title="Toggle High Thinking Mode (Pro Model)"
        >
          <Brain size={12} />
          {highThinking ? 'PRO MODE' : 'STD MODE'}
        </button>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gradient-to-b from-black/80 to-black/40">
        {messages.length === 0 && (
          <div className="text-center text-green-500/30 font-mono text-xs mt-10">
            SYSTEM ONLINE. EMILY IS WAITING.
          </div>
        )}
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-[85%] p-3 rounded border font-mono text-sm ${
                msg.role === 'user' 
                  ? 'bg-[#1a1a1a] border-[#333] text-green-400' 
                  : 'bg-green-950/20 border-green-500/30 text-green-300'
              }`}
            >
              <div className="text-[10px] opacity-50 mb-1 uppercase tracking-wider">
                {msg.role === 'user' ? 'DUSTIN' : 'EMILY'}
              </div>
              <div className="markdown-body prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-black/50 prose-pre:border prose-pre:border-[#333]">
                <Markdown>{msg.text}</Markdown>
              </div>
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="flex justify-start">
            <div className="max-w-[85%] p-3 rounded border bg-green-950/20 border-green-500/30 text-green-300 font-mono text-sm flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-green-500" />
              <span className="animate-pulse text-xs">PROCESSING...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-[#1a1a1a] border-t border-[#333]">
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ENTER COMMAND..."
            className="flex-1 bg-black border border-[#333] text-green-400 font-mono text-sm p-2 focus:outline-none focus:border-green-500 placeholder-green-500/30"
            disabled={isThinking}
          />
          <button
            type="submit"
            disabled={isThinking || !input.trim()}
            className="bg-black border border-[#333] text-green-500 hover:bg-green-500/20 hover:border-green-500 px-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
