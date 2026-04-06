import { useState, useRef } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Loader2, Music, Play, Square } from 'lucide-react';

export function MusicGen() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [lyrics, setLyrics] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);
    setAudioUrl(null);
    setLyrics('');

    try {
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await window.aistudio.openSelectKey();
        }
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const response = await ai.models.generateContentStream({
        model: "lyria-3-clip-preview",
        contents: prompt,
      });

      let audioBase64 = "";
      let fetchedLyrics = "";
      let mimeType = "audio/wav";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
          if (part.text && !fetchedLyrics) {
            fetchedLyrics = part.text;
            setLyrics(fetchedLyrics);
          }
        }
      }

      if (audioBase64) {
        const binary = atob(audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
      } else {
        throw new Error("No audio data returned.");
      }

    } catch (err: any) {
      console.error("Music generation error:", err);
      setError(err.message || "Failed to generate music.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <form onSubmit={handleGenerate} className="flex flex-col gap-2">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="DESCRIBE THE MUSIC (e.g., 'A 30-second cinematic orchestral track')..."
          className="bg-[#050b14] border border-blue-500/30 text-blue-400 font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 resize-none h-20 custom-scrollbar transition-colors"
          disabled={isGenerating}
        />
        <button
          type="submit"
          disabled={isGenerating || !prompt.trim()}
          className="bg-blue-500/10 border border-blue-500/30 text-blue-500 hover:bg-blue-500/20 hover:border-blue-500 p-2 rounded transition-colors disabled:opacity-50 font-mono text-xs flex items-center justify-center gap-2"
        >
          {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Music size={14} />}
          {isGenerating ? 'GENERATING...' : 'GENERATE MUSIC'}
        </button>
      </form>

      {error && (
        <div className="text-red-500 font-mono text-xs p-2 border border-red-500/30 bg-red-500/10 rounded">
          ERROR: {error}
        </div>
      )}

      <div className="flex-1 border border-blue-500/30 bg-[#050b14] rounded flex flex-col p-4 overflow-y-auto custom-scrollbar shadow-inner">
        {audioUrl ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-center p-4 bg-[#0a1120] border border-blue-500/30 rounded">
              <audio ref={audioRef} src={audioUrl} controls className="w-full h-8" />
            </div>
            {lyrics && (
              <div className="text-blue-400 font-mono text-xs whitespace-pre-wrap">
                <div className="text-blue-500/50 mb-2 uppercase tracking-widest border-b border-blue-500/30 pb-1">LYRICS / METADATA</div>
                {lyrics}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-blue-500/30 font-mono text-[10px] text-center">
            AUDIO OUTPUT WILL APPEAR HERE
          </div>
        )}
      </div>
    </div>
  );
}
