import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Loader2, Mic, Square, Radio } from 'lucide-react';

export function LiveVoice() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('DISCONNECTED');
  
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  const connect = async () => {
    setIsConnecting(true);
    setError(null);
    setStatus('CONNECTING...');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "You are MetalHead. Be helpful, direct, and concise. Respond naturally to voice input.",
        },
        callbacks: {
          onopen: async () => {
            setStatus('CONNECTED. LISTENING...');
            setIsConnected(true);
            setIsConnecting(false);
            nextPlayTimeRef.current = 0;
            
            // Setup microphone
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate: 16000 } });
              mediaStreamRef.current = stream;
              
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
              audioContextRef.current = audioCtx;
              
              const source = audioCtx.createMediaStreamSource(stream);
              sourceRef.current = source;
              
              const processor = audioCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;
              
              processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                // Convert Float32 to Int16
                const pcm16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) {
                  let s = Math.max(-1, Math.min(1, inputData[i]));
                  pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                }
                
                // Convert to base64
                const buffer = new Uint8Array(pcm16.buffer);
                let binary = '';
                for (let i = 0; i < buffer.byteLength; i++) {
                  binary += String.fromCharCode(buffer[i]);
                }
                const base64Data = btoa(binary);
                
                sessionPromise.then(session => {
                  session.sendRealtimeInput({
                    audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                  });
                });
              };
              
              source.connect(processor);
              processor.connect(audioCtx.destination);
              
            } catch (err) {
              console.error("Mic error:", err);
              setError("Microphone access denied or failed.");
              disconnect();
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              // Play received audio
              const binary = atob(base64Audio);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
              }
              
              // Convert PCM16 to Float32
              const pcm16 = new Int16Array(bytes.buffer);
              const float32 = new Float32Array(pcm16.length);
              for (let i = 0; i < pcm16.length; i++) {
                float32[i] = pcm16[i] / 32768.0;
              }
              
              if (audioContextRef.current) {
                const audioBuffer = audioContextRef.current.createBuffer(1, float32.length, 24000);
                audioBuffer.getChannelData(0).set(float32);
                
                const source = audioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(audioContextRef.current.destination);
                
                // Queue the audio to prevent overlapping
                const currentTime = audioContextRef.current.currentTime;
                if (nextPlayTimeRef.current < currentTime) {
                  nextPlayTimeRef.current = currentTime;
                }
                source.start(nextPlayTimeRef.current);
                nextPlayTimeRef.current += audioBuffer.duration;
              }
            }
          },
          onclose: () => {
            disconnect();
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setError("Connection error occurred.");
            disconnect();
          }
        }
      });
      
      sessionRef.current = await sessionPromise;
      
    } catch (err: any) {
      console.error("Setup error:", err);
      setError(err.message || "Failed to connect to Live API.");
      setIsConnecting(false);
      setIsConnected(false);
      setStatus('DISCONNECTED');
    }
  };

  const disconnect = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {}
      sessionRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
    setStatus('DISCONNECTED');
  };

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div className={`text-xs font-mono tracking-widest ${isConnected ? 'text-blue-400 animate-pulse' : 'text-blue-500/50'}`}>
          {status}
        </div>
        
        {!isConnected ? (
          <button
            onClick={connect}
            disabled={isConnecting}
            className="w-32 h-32 rounded-full bg-[#050b14] border-2 border-blue-500/30 text-blue-500 hover:border-blue-500 hover:bg-blue-500/10 flex flex-col items-center justify-center gap-3 transition-all disabled:opacity-50"
          >
            {isConnecting ? <Loader2 size={32} className="animate-spin" /> : <Radio size={32} />}
            <span className="font-mono text-[10px] uppercase tracking-widest">CONNECT LIVE</span>
          </button>
        ) : (
          <button
            onClick={disconnect}
            className="w-32 h-32 rounded-full bg-red-950/50 border-2 border-red-500 text-red-500 hover:bg-red-500/20 flex flex-col items-center justify-center gap-3 transition-all animate-pulse"
          >
            <Square size={32} fill="currentColor" />
            <span className="font-mono text-[10px] uppercase tracking-widest">DISCONNECT</span>
          </button>
        )}
      </div>

      {error && (
        <div className="text-red-500 font-mono text-xs p-2 border border-red-500/30 bg-red-500/10 rounded">
          ERROR: {error}
        </div>
      )}
    </div>
  );
}
