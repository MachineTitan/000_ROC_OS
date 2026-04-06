import { useState } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Loader2, Volume2, Play, Square } from 'lucide-react';
import { useAppStore } from '../../store';

export function TTS() {
  const [text, setText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isPlaying, setIsPlaying } = useAppStore();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (base64Audio) {
        setIsPlaying(true);
        const binary = atob(base64Audio);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBuffer = await audioContext.decodeAudioData(bytes.buffer);
        
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        
        source.onended = () => setIsPlaying(false);
        source.start();
      } else {
        throw new Error("No audio data returned.");
      }

    } catch (err: any) {
      console.error("TTS error:", err);
      setError(err.message || "Failed to generate speech.");
      setIsPlaying(false);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <form onSubmit={handleGenerate} className="flex flex-col gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="ENTER TEXT TO SPEAK..."
          className="bg-[#050b14] border border-blue-500/30 text-blue-400 font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 resize-none h-24 custom-scrollbar transition-colors"
          disabled={isGenerating}
        />
        <button
          type="submit"
          disabled={isGenerating || !text.trim()}
          className="bg-blue-500/10 border border-blue-500/30 text-blue-500 hover:bg-blue-500/20 hover:border-blue-500 p-2 rounded transition-colors disabled:opacity-50 font-mono text-xs flex items-center justify-center gap-2"
        >
          {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
          {isGenerating ? 'GENERATING...' : 'GENERATE SPEECH'}
        </button>
      </form>

      {error && (
        <div className="text-red-500 font-mono text-xs p-2 border border-red-500/30 bg-red-500/10 rounded">
          ERROR: {error}
        </div>
      )}

      <div className="flex-1 border border-blue-500/30 bg-[#050b14] rounded flex flex-col items-center justify-center p-4 shadow-inner gap-4">
        {isPlaying ? (
          <>
            <div className="w-16 h-16 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center animate-pulse text-green-400">
              <Volume2 size={32} />
            </div>
            <div className="text-green-400 font-mono text-xs animate-pulse">PLAYING AUDIO...</div>
          </>
        ) : (
          <div className="text-blue-500/30 font-mono text-[10px] text-center">
            AUDIO WILL PLAY AUTOMATICALLY
          </div>
        )}
      </div>
    </div>
  );
}
