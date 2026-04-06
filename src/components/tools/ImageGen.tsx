import { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Loader2, Image as ImageIcon, Download } from 'lucide-react';

export function ImageGen() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);
    setImageUrl(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }]
        }
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          setImageUrl(`data:image/png;base64,${base64EncodeString}`);
          foundImage = true;
          break;
        }
      }
      
      if (!foundImage) {
        throw new Error("No image returned from model.");
      }

    } catch (err: any) {
      console.error("Image generation error:", err);
      setError(err.message || "Failed to generate image.");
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
          placeholder="DESCRIBE THE IMAGE..."
          className="bg-[#050b14] border border-blue-500/30 text-blue-400 font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 resize-none h-20 custom-scrollbar transition-colors"
          disabled={isGenerating}
        />
        <button
          type="submit"
          disabled={isGenerating || !prompt.trim()}
          className="bg-blue-500/10 border border-blue-500/30 text-blue-500 hover:bg-blue-500/20 hover:border-blue-500 p-2 rounded transition-colors disabled:opacity-50 font-mono text-xs flex items-center justify-center gap-2"
        >
          {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
          {isGenerating ? 'GENERATING...' : 'GENERATE IMAGE'}
        </button>
      </form>

      {error && (
        <div className="text-red-500 font-mono text-xs p-2 border border-red-500/30 bg-red-500/10 rounded">
          ERROR: {error}
        </div>
      )}

      <div className="flex-1 border border-blue-500/30 bg-[#050b14] rounded flex items-center justify-center overflow-hidden relative shadow-inner">
        {imageUrl ? (
          <>
            <img src={imageUrl} alt="Generated" className="object-contain w-full h-full" referrerPolicy="no-referrer" />
            <a 
              href={imageUrl} 
              download="generated-image.png"
              className="absolute bottom-2 right-2 p-2 bg-[#0a1120]/80 text-blue-500 hover:text-blue-400 rounded border border-blue-500/30 hover:border-blue-500 transition-colors"
            >
              <Download size={16} />
            </a>
          </>
        ) : (
          <div className="text-blue-500/30 font-mono text-[10px] text-center p-4">
            IMAGE OUTPUT WILL APPEAR HERE
          </div>
        )}
      </div>
    </div>
  );
}
