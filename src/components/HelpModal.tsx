import { X, ExternalLink, Info, Settings, Shield, Globe, Download } from 'lucide-react';

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#0a1120] border border-blue-500/30 rounded-xl shadow-[0_0_40px_rgba(59,130,246,0.2)] w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="bg-[#0f172a] p-4 border-b border-blue-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="text-[#93c5fd]" size={20} />
            <h2 className="text-[#93c5fd] font-mono text-lg uppercase tracking-widest font-bold">System Info & Help</h2>
          </div>
          <button onClick={onClose} className="text-blue-500/50 hover:text-[#93c5fd] transition-colors p-1 rounded hover:bg-blue-500/10">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-8 font-sans text-blue-100/80">
          
          {/* About ROC.OS */}
          <section>
            <h3 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest border-b border-blue-500/20 pb-2 mb-3 flex items-center gap-2">
              <Shield size={14} />
              About ROC.OS
            </h3>
            
            <div className="flex flex-wrap gap-2 mb-4">
              <a 
                href="https://drive.google.com/drive/folders/16aAgPiA3MttWDM6IY7tsOdNmRBDC1Rz9?usp=sharing" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                G-Drive
              </a>
              <a 
                href="https://github.com/MachineTitan" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                GitHub
              </a>
              <a 
                href="https://aistudio.google.com/projects?showAssistant=true&showPreview=true&project=gen-lang-client-0896811627" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                Firebase Projects
              </a>
              <a 
                href="https://console.cloud.google.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                Cloud Console
              </a>
              <a 
                href="https://aistudio.google.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                AI Studio
              </a>
              <a 
                href="https://console.cloud.google.com/vertex-ai" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 hover:text-[#93c5fd] transition-colors font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5"
              >
                Vertex AI
              </a>
            </div>

            <p className="text-sm leading-relaxed">
              ROC.OS is your centralized workstation environment. It integrates advanced AI capabilities (via MetalHead and other personas) with essential tools for image generation, music creation, video analysis, and more.
            </p>
          </section>

          {/* Firebase & Data */}
          <section>
            <h3 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest border-b border-blue-500/20 pb-2 mb-3 flex items-center gap-2">
              <ExternalLink size={14} />
              Data Storage & Firebase
            </h3>
            <p className="text-sm leading-relaxed mb-2">
              Your data is securely stored in your Google Firebase account. Conversations are isolated per persona, meaning ROC.OS and Emily do not share chat history.
            </p>
            <ul className="list-disc list-inside text-sm space-y-2 text-blue-300/70 mb-4">
              <li><strong>Database:</strong> Firestore (NoSQL)</li>
              <li><strong>Authentication:</strong> Google Sign-In</li>
              <li><strong>Project Name:</strong> The Emily Project</li>
              <li><strong>Quotas:</strong> Firebase has daily usage limits (Spark Plan). If you receive a "Quota exceeded" error, your limits will reset the next day. You can monitor your usage in the Firebase Console.</li>
            </ul>
            <a 
              href="https://console.firebase.google.com/project/emily-project-03202026/firestore/databases/ai-studio-3a8be1f9-b080-4300-8a95-554209a26bc7/data" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/20 transition-colors font-mono text-xs"
            >
              Open Firebase Console <ExternalLink size={12} />
            </a>
          </section>

          {/* Google Drive Integration */}
          <section>
            <h3 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest border-b border-blue-500/20 pb-2 mb-3 flex items-center gap-2">
              <ExternalLink size={14} />
              Google Drive Integration
            </h3>
            <p className="text-sm leading-relaxed mb-2">
              While there is no native Google Drive file picker built into the UI, you can easily use Google Drive files in two ways:
            </p>
            <ul className="list-disc list-inside text-sm space-y-2 text-blue-300/70">
              <li><strong>Persona Images:</strong> Right-click an image in Google Drive, select "Share", change access to "Anyone with the link", and paste that link into the Persona Image URL field.</li>
              <li><strong>Chat Attachments:</strong> You can paste public Google Drive links directly into the chat for the AI to analyze, or download the file to your PC and use the attachment (paperclip) button.</li>
            </ul>
          </section>

          {/* Settings & Controls */}
          <section>
            <h3 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest border-b border-blue-500/20 pb-2 mb-3 flex items-center gap-2">
              <Settings size={14} />
              Settings & Controls
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">Chat Sessions</h4>
                <p className="text-xs text-blue-400/60">Start a new session using the [+] button in the Chat History panel. Old sessions are saved automatically and can be resumed or deleted at any time.</p>
              </div>
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">AI Personas</h4>
                <p className="text-xs text-blue-400/60">Use the dropdown in the MetalHead Chat panel to switch between different AI personalities. Click "PERSONAS" in the top header to create custom ones.</p>
              </div>
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">PRO Mode</h4>
                <p className="text-xs text-blue-400/60">Toggle PRO MODE in the chat header to enable high-level thinking (Gemini 3.1 Pro) for complex coding or math tasks. STD MODE is faster for general chat.</p>
              </div>
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">Voice & Attachments</h4>
                <p className="text-xs text-blue-400/60">Click the Microphone to dictate your message. Click the Paperclip to attach images, audio, or text files for the AI to analyze.</p>
              </div>
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">System Directory</h4>
                <p className="text-xs text-blue-400/60">Access your saved links via the menu icon in the top left corner. Add new URLs to keep your workspace organized.</p>
              </div>
              <div className="bg-[#050b14] border border-blue-500/20 p-3 rounded">
                <h4 className="text-[#93c5fd] font-mono text-xs mb-1">Multimedia Tools</h4>
                <p className="text-xs text-blue-400/60">The right panel contains tools for generating images, creating music, analyzing videos, and real-time voice conversations.</p>
              </div>
            </div>
          </section>

          {/* Access & Portability */}
          <section>
            <h3 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest border-b border-blue-500/20 pb-2 mb-3 flex items-center gap-2">
              <Globe size={14} />
              Accessing ROC.OS Anywhere
            </h3>
            <p className="text-sm leading-relaxed mb-2">
              Because ROC.OS relies on cloud services (Firebase for data, Gemini for AI), it requires an internet connection to function. This means <strong>you do not need to carry it on a hard drive!</strong>
            </p>
            <ul className="list-disc list-inside text-sm space-y-2 text-blue-300/70 mb-4">
              <li><strong>Play from Anywhere:</strong> You can access this app from any computer, tablet, or phone by simply opening Google Chrome and navigating to your <strong>Shared App URL</strong>.</li>
              <li><strong>Bookmark It:</strong> Save the URL in your browser bookmarks for instant access. As long as you log in with your Google account, all your personas and history will be there.</li>
            </ul>
            
            <h4 className="text-[#93c5fd] font-mono text-xs mb-2 mt-4 flex items-center gap-2">
              <Download size={12} />
              Exporting to a Hard Drive (Advanced)
            </h4>
            <p className="text-sm leading-relaxed mb-2 text-blue-300/70">
              If you want to backup the actual source code to your external HDD, you can use the <strong>Export to ZIP</strong> option in the AI Studio settings menu (the gear icon in the top right of the AI Studio editor). 
              <br/><br/>
              <em>Note: Running the raw code from a hard drive requires installing developer tools (Node.js) on the computer you plug it into. Using the web URL is highly recommended for portability.</em>
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
