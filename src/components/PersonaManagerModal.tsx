import { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { X, Plus, Trash2, Edit2, Save, Upload, AlertTriangle } from 'lucide-react';

interface Persona {
  id: string;
  name: string;
  tagline: string;
  systemId: string;
  voice: string;
  role: string;
  image: string;
  instruction: string;
}

export function PersonaManagerModal({ onClose }: { onClose: () => void }) {
  const { user } = useAppStore();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Persona>>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'personas'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p: Persona[] = [];
      snapshot.forEach((doc) => {
        p.push({ id: doc.id, ...doc.data() } as Persona);
      });
      setPersonas(p);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSave = async () => {
    if (!user || !formData.name || !formData.instruction) return;
    
    try {
      if (editingId === 'new') {
        await addDoc(collection(db, 'personas'), {
          uid: user.uid,
          name: formData.name,
          tagline: formData.tagline || 'Custom Persona',
          systemId: formData.systemId || `CUST-${Math.floor(Math.random() * 1000)}`,
          voice: formData.voice || 'Zephyr',
          role: formData.role || 'Custom',
          image: formData.image || 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=400&auto=format&fit=crop',
          instruction: formData.instruction,
          createdAt: serverTimestamp()
        });
      } else if (editingId) {
        await updateDoc(doc(db, 'personas', editingId), {
          name: formData.name,
          tagline: formData.tagline,
          systemId: formData.systemId,
          voice: formData.voice,
          role: formData.role,
          image: formData.image,
          instruction: formData.instruction
        });
      }
      setEditingId(null);
      setFormData({});
    } catch (error) {
      console.error("Error saving persona:", error);
      alert("Failed to save persona. Check console for details.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'personas', id));
      setDeleteConfirmId(null);
      if (editingId === id) {
        setEditingId(null);
        setFormData({});
      }
    } catch (error) {
      console.error("Error deleting persona:", error);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (limit to ~500KB to save Firestore space)
    if (file.size > 500 * 1024) {
      alert("Image is too large. Please use an image under 500KB, or paste a URL.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData({ ...formData, image: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#0a1120] border border-blue-500/30 rounded-xl shadow-[0_0_40px_rgba(59,130,246,0.2)] w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#0f172a] p-4 border-b border-blue-500/30 flex items-center justify-between">
          <h2 className="text-[#93c5fd] font-mono text-lg uppercase tracking-widest font-bold">Persona Manager</h2>
          <button onClick={onClose} className="text-blue-500/50 hover:text-[#93c5fd] transition-colors p-1 rounded hover:bg-blue-500/10">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* List */}
          <div className="w-1/3 border-r border-blue-500/30 bg-[#050b14] flex flex-col">
            <div className="p-3 border-b border-blue-500/20">
              <button
                onClick={() => {
                  setEditingId('new');
                  setFormData({ voice: 'Zephyr', role: 'Custom', image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=400&auto=format&fit=crop' });
                }}
                className="w-full flex items-center justify-center gap-2 bg-blue-500/20 hover:bg-blue-500/30 text-[#93c5fd] p-2 rounded font-mono text-sm transition-colors border border-blue-500/50"
              >
                <Plus size={16} /> New Persona
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
              {personas.map(p => (
                <div key={p.id} className={`p-3 rounded border transition-colors flex justify-between items-center ${editingId === p.id ? 'bg-blue-500/20 border-blue-500/50' : 'bg-[#0a1120] border-blue-500/20 hover:border-blue-500/40'}`}>
                  <div>
                    <div className="text-[#93c5fd] font-mono text-sm font-bold">{p.name}</div>
                    <div className="text-blue-500/50 font-mono text-xs">{p.tagline}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditingId(p.id); setFormData(p); }} className="text-blue-400 hover:text-white"><Edit2 size={14} /></button>
                    <button onClick={() => setDeleteConfirmId(p.id)} className="text-red-400 hover:text-red-300"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
              {personas.length === 0 && (
                <div className="text-center text-blue-500/50 font-mono text-xs p-4">No custom personas found.</div>
              )}
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 bg-[#0a1120] p-6 overflow-y-auto custom-scrollbar">
            {editingId ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">Name</label>
                    <input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="e.g. Jarvis" />
                  </div>
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">Tagline</label>
                    <input type="text" value={formData.tagline || ''} onChange={e => setFormData({...formData, tagline: e.target.value})} className="w-full bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="e.g. Tactical Assistant" />
                  </div>
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">System ID</label>
                    <input type="text" value={formData.systemId || ''} onChange={e => setFormData({...formData, systemId: e.target.value})} className="w-full bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="e.g. JRV-01" />
                  </div>
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">Voice</label>
                    <input type="text" value={formData.voice || ''} onChange={e => setFormData({...formData, voice: e.target.value})} className="w-full bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="e.g. Zephyr" />
                  </div>
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">Role</label>
                    <input type="text" value={formData.role || ''} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="e.g. Analyst" />
                  </div>
                  <div>
                    <label className="block text-blue-500/70 font-mono text-xs mb-1">Image URL or Upload</label>
                    <div className="flex gap-2">
                      <input type="text" value={formData.image || ''} onChange={e => setFormData({...formData, image: e.target.value})} className="flex-1 bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500" placeholder="https://..." />
                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-2 bg-blue-500/10 border border-blue-500/30 rounded hover:bg-blue-500/20 transition-colors text-blue-400"
                        title="Upload Image (Max 500KB)"
                      >
                        <Upload size={16} />
                      </button>
                    </div>
                    <p className="text-[10px] text-blue-500/50 mt-1 font-mono">Note: Uploading uses database space. For larger images, paste a public Google Drive link.</p>
                  </div>
                </div>
                <div>
                  <label className="block text-blue-500/70 font-mono text-xs mb-1">System Instructions</label>
                  <textarea value={formData.instruction || ''} onChange={e => setFormData({...formData, instruction: e.target.value})} className="w-full h-40 bg-[#050b14] border border-blue-500/30 rounded p-2 text-[#93c5fd] font-mono text-sm focus:outline-none focus:border-blue-500 custom-scrollbar" placeholder="You are a helpful assistant..." />
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t border-blue-500/20">
                  <button onClick={() => setEditingId(null)} className="px-4 py-2 rounded font-mono text-sm text-blue-400 hover:bg-blue-500/10 transition-colors">Cancel</button>
                  <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 border border-blue-500/50 text-[#93c5fd] rounded font-mono text-sm hover:bg-blue-500/30 transition-colors"><Save size={16} /> Save Persona</button>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-blue-500/30 font-mono text-sm">
                Select a persona to edit or create a new one.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0a1120] border border-red-500/50 rounded-xl shadow-[0_0_40px_rgba(239,68,68,0.2)] w-full max-w-sm overflow-hidden flex flex-col">
            <div className="bg-[#0f172a] p-4 border-b border-red-500/30 flex items-center gap-2">
              <AlertTriangle className="text-red-400" size={20} />
              <h2 className="text-red-400 font-mono text-lg uppercase tracking-widest font-bold">Confirm Deletion</h2>
            </div>
            <div className="p-6">
              <p className="text-blue-100/80 font-mono text-sm mb-6">
                Are you sure you want to delete this persona? This action cannot be undone and will permanently remove the persona profile.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setDeleteConfirmId(null)} 
                  className="px-4 py-2 rounded font-mono text-sm text-blue-400 hover:bg-blue-500/10 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDelete(deleteConfirmId)} 
                  className="px-4 py-2 bg-red-500/20 border border-red-500/50 text-red-400 rounded font-mono text-sm hover:bg-red-500/30 transition-colors"
                >
                  Delete Persona
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
