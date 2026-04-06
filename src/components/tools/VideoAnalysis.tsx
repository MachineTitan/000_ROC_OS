import { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Loader2, Video, Upload } from 'lucide-react';
import Markdown from 'react-markdown';

export function VideoAnalysis() {
  const [prompt, setPrompt] = useState('Analyze this video and provide a detailed summary.');
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          
          const response = await ai.models.generateContent({
            model: 'gemini-3.1-pro-preview',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: file.type
                  }
                },
                { text: prompt }
              ]
            }
          });

          setResult(response.text || "No analysis returned.");
        } catch (err: any) {
          console.error("Analysis error:", err);
          setError(err.message || "Failed to analyze video.");
        } finally {
          setIsAnalyzing(false);
        }
      };
      
      reader.onerror = () => {
        setError("Failed to read file.");
        setIsAnalyzing(false);
      };

    } catch (err: any) {
      console.error("Setup error:", err);
      setError(err.message || "Failed to setup analysis.");
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <form onSubmit={handleAnalyze} className="flex flex-col gap-2">
        <div className="flex items-center gap-2 bg-[#050b14] border border-blue-500/30 p-2 rounded transition-colors">
          <input
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
            id="video-upload"
            disabled={isAnalyzing}
          />
          <label 
            htmlFor="video-upload" 
            className="flex-1 cursor-pointer flex items-center gap-2 text-blue-400 font-mono text-xs hover:text-blue-300"
          >
            <Upload size={14} />
            {file ? file.name : 'SELECT VIDEO FILE...'}
          </label>
        </div>
        
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="PROMPT FOR ANALYSIS..."
          className="bg-[#050b14] border border-blue-500/30 text-blue-400 font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 resize-none h-16 custom-scrollbar transition-colors"
          disabled={isAnalyzing}
        />
        <button
          type="submit"
          disabled={isAnalyzing || !file}
          className="bg-blue-500/10 border border-blue-500/30 text-blue-500 hover:bg-blue-500/20 hover:border-blue-500 p-2 rounded transition-colors disabled:opacity-50 font-mono text-xs flex items-center justify-center gap-2"
        >
          {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Video size={14} />}
          {isAnalyzing ? 'ANALYZING...' : 'ANALYZE VIDEO'}
        </button>
      </form>

      {error && (
        <div className="text-red-500 font-mono text-xs p-2 border border-red-500/30 bg-red-500/10 rounded">
          ERROR: {error}
        </div>
      )}

      <div className="flex-1 border border-blue-500/30 bg-[#050b14] rounded p-4 overflow-y-auto custom-scrollbar shadow-inner">
        {result ? (
          <div className="markdown-body prose prose-invert prose-sm max-w-none text-blue-400 font-mono text-xs">
            <Markdown>{result}</Markdown>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-blue-500/30 font-mono text-[10px] text-center">
            ANALYSIS OUTPUT WILL APPEAR HERE
          </div>
        )}
      </div>
    </div>
  );
}
