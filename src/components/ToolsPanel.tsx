import { useState } from 'react';
import { useAppStore } from '../store';
import { Image as ImageIcon, Music, Video, Mic, Volume2, Radio } from 'lucide-react';
import { ImageGen } from './tools/ImageGen';
import { MusicGen } from './tools/MusicGen';
import { VideoAnalysis } from './tools/VideoAnalysis';
import { AudioTranscription } from './tools/AudioTranscription';
import { TTS } from './tools/TTS';
import { LiveVoice } from './tools/LiveVoice';

export function ToolsPanel() {
  const { user } = useAppStore();
  const [activeTool, setActiveTool] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="h-full flex items-center justify-center text-blue-500/50 font-mono text-sm p-4 text-center border border-blue-500/30 bg-[#0a1120] rounded-xl shadow-lg">
        CONNECT TO ACCESS TOOLS
      </div>
    );
  }

  const tools = [
    { id: 'live', icon: Radio, label: 'LIVE VOICE' },
    { id: 'image', icon: ImageIcon, label: 'IMAGE GEN' },
    { id: 'music', icon: Music, label: 'MUSIC GEN' },
    { id: 'video', icon: Video, label: 'VIDEO ANALYSIS' },
    { id: 'audio', icon: Mic, label: 'TRANSCRIPTION' },
    { id: 'tts', icon: Volume2, label: 'TEXT TO SPEECH' },
  ];

  return (
    <div className="h-full flex flex-col border border-blue-500/30 bg-[#0a1120] rounded-xl overflow-hidden shadow-[0_0_20px_rgba(59,130,246,0.1)]">
      <div className="bg-[#0f172a] p-3 border-b border-blue-500/30 flex items-center justify-between">
        <h2 className="text-blue-400 font-mono text-sm uppercase tracking-widest">Multimedia Tools</h2>
      </div>

      <div className="flex border-b border-blue-500/30 bg-[#050b14] overflow-x-auto custom-scrollbar p-2 gap-2">
        {tools.map(tool => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              className={`flex items-center gap-2 px-4 py-2 font-mono text-xs whitespace-nowrap transition-all rounded shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_4px_rgba(0,0,0,0.5)] border-t border-l border-b-2 border-r-2 ${
                activeTool === tool.id 
                  ? 'bg-blue-600/30 text-[#93c5fd] border-t-blue-400/50 border-l-blue-400/50 border-b-blue-900/80 border-r-blue-900/80 translate-y-[1px] shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]' 
                  : 'bg-blue-900/20 text-blue-500/70 border-t-blue-500/30 border-l-blue-500/30 border-b-blue-950 border-r-blue-950 hover:bg-blue-800/30 hover:text-blue-400'
              }`}
            >
              <Icon size={14} />
              {tool.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar bg-gradient-to-b from-[#0a1120] to-[#050b14]">
        {!activeTool ? (
          <div className="h-full flex items-center justify-center text-blue-500/30 font-mono text-xs text-center">
            SELECT A TOOL FROM THE MENU ABOVE
          </div>
        ) : (
          <div className="h-full">
            {activeTool === 'live' && <LiveVoice />}
            {activeTool === 'image' && <ImageGen />}
            {activeTool === 'music' && <MusicGen />}
            {activeTool === 'video' && <VideoAnalysis />}
            {activeTool === 'audio' && <AudioTranscription />}
            {activeTool === 'tts' && <TTS />}
          </div>
        )}
      </div>
    </div>
  );
}


