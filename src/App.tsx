/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Auth } from './components/Auth';
import { SystemLinks } from './components/SystemLinks';
import { MetalHeadChat } from './components/MetalHeadChat';
import { ToolsPanel } from './components/ToolsPanel';
import { HelpModal } from './components/HelpModal';
import { PersonaManagerModal } from './components/PersonaManagerModal';
import { Menu, HelpCircle, Users } from 'lucide-react';
import { useAppStore } from './store';

export default function App() {
  const [showLinks, setShowLinks] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showPersonas, setShowPersonas] = useState(false);
  const { isListening, isPlaying } = useAppStore();

  // Determine glow class based on state
  let logoGlowClass = 'shadow-[0_0_15px_rgba(59,130,246,0.3)] border-blue-500/30 text-blue-400 bg-blue-500/10'; // Default subtle blue
  if (isListening) {
    logoGlowClass = 'shadow-[0_0_25px_rgba(239,68,68,0.8)] border-red-500/60 text-red-400 bg-red-500/10 animate-pulse'; // Bright red pulse
  } else if (isPlaying) {
    logoGlowClass = 'shadow-[0_0_25px_rgba(34,197,94,0.8)] border-green-500/60 text-green-400 bg-green-500/10 animate-pulse'; // Bright green pulse
  }

  return (
    <div className="h-screen bg-[#050b14] text-[#60a5fa] p-4 flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="relative flex-none flex items-center justify-between border border-blue-500/30 rounded-xl p-4 mb-4 shadow-[0_0_20px_rgba(59,130,246,0.15)] bg-[#0a1120] overflow-visible z-50">
        <div className="absolute inset-0 bg-perforated opacity-20 pointer-events-none rounded-xl" />
        
        <div className="flex items-center gap-4 relative z-10">
          <button 
            onClick={() => setShowLinks(!showLinks)}
            className="p-2 bg-blue-500/10 border border-blue-500/30 rounded hover:bg-blue-500/20 transition-colors"
          >
            <Menu size={24} className="text-[#93c5fd]" />
          </button>
          <div className="hidden sm:block">
            <h1 className="text-2xl font-mono font-bold tracking-widest text-[#93c5fd] drop-shadow-[0_0_8px_rgba(147,197,253,0.6)]">
              ROC.OS
            </h1>
            <div className="text-[10px] font-mono text-[#60a5fa]/70 uppercase tracking-widest">
              Workstation Environment v2.0
            </div>
          </div>
        </div>

        {/* Center Logo / Status Indicator */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
          <div className={`px-4 py-2 sm:px-6 sm:py-2.5 rounded border transition-all duration-300 flex items-center justify-center font-mono font-bold tracking-widest uppercase text-xs sm:text-sm ${logoGlowClass}`}>
            ROC.OS
          </div>
        </div>

        <div className="flex items-center gap-4 relative z-10">
          <button
            onClick={() => setShowPersonas(true)}
            className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 border border-blue-500/30 rounded hover:bg-blue-500/20 transition-colors text-[#93c5fd] font-mono text-xs uppercase tracking-widest"
          >
            <Users size={16} />
            <span className="hidden sm:inline">Personas</span>
          </button>
          <button
            onClick={() => setShowHelp(true)}
            className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 border border-blue-500/30 rounded hover:bg-blue-500/20 transition-colors text-[#93c5fd] font-mono text-xs uppercase tracking-widest"
          >
            <HelpCircle size={16} />
            <span className="hidden sm:inline">Help / Info</span>
          </button>
          <div className="h-10 w-px bg-blue-500/30 hidden sm:block" />
          <Auth />
        </div>

        {/* Floating System Links */}
        {showLinks && (
          <div className="absolute top-full left-0 mt-2 w-80 z-50">
            <SystemLinks onClose={() => setShowLinks(false)} />
          </div>
        )}
        
        {/* Help Modal */}
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
        {/* Persona Manager Modal */}
        {showPersonas && <PersonaManagerModal onClose={() => setShowPersonas(false)} />}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 relative z-10">
        {/* Center Panel: MetalHead Chat */}
        <div className="lg:col-span-8 h-full min-h-0 flex flex-col">
          <MetalHeadChat />
        </div>

        {/* Right Panel: Tools */}
        <div className="lg:col-span-4 h-full min-h-0 flex flex-col">
          <ToolsPanel />
        </div>
      </main>
    </div>
  );
}

