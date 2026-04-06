import { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Loader2, Mic, Square } from 'lucide-react';
import Markdown from 'react-markdown';

export function AudioTranscription() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);
      setResult(null);
    } catch (err: any) {
      console.error("Microphone error:", err);
      setError("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: audioBlob.type
                  }
                },
                { text: "Transcribe this audio exactly as spoken." }
              ]
            }
          });

          setResult(response.text || "No transcription returned.");
        } catch (err: any) {
          console.error("Transcription error:", err);
          setError(err.message || "Failed to transcribe audio.");
        } finally {
          setIsTranscribing(false);
        }
      };
      
      reader.onerror = () => {
        setError("Failed to read audio data.");
        setIsTranscribing(false);
      };
    } catch (err: any) {
      console.error("Setup error:", err);
      setError(err.message || "Failed to setup transcription.");
      setIsTranscribing(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex justify-center py-4">
        {!isRecording ? (
          <button
            onClick={startRecording}
            disabled={isTranscribing}
            className="w-24 h-24 rounded-full bg-[#050b14] border-2 border-blue-500/30 text-blue-500 hover:border-blue-500 hover:bg-blue-500/10 flex flex-col items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Mic size={32} />
            <span className="font-mono text-[10px] uppercase tracking-widest">RECORD</span>
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="w-24 h-24 rounded-full bg-red-950/50 border-2 border-red-500 text-red-500 hover:bg-red-500/20 flex flex-col items-center justify-center gap-2 transition-all animate-pulse"
          >
            <Square size={24} fill="currentColor" />
            <span className="font-mono text-[10px] uppercase tracking-widest">STOP</span>
          </button>
        )}
      </div>

      {isTranscribing && (
        <div className="flex items-center justify-center gap-2 text-blue-500 font-mono text-xs">
          <Loader2 size={14} className="animate-spin" />
          TRANSCRIBING AUDIO...
        </div>
      )}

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
            TRANSCRIPTION OUTPUT WILL APPEAR HERE
          </div>
        )}
      </div>
    </div>
  );
}
