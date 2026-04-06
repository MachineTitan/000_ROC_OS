import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { Plus, Trash2, ExternalLink, X } from 'lucide-react';

interface Bookmark {
  id: string;
  title: string;
  url: string;
}

export function SystemLinks({ onClose }: { onClose: () => void }) {
  const { user } = useAppStore();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'bookmarks'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bks: Bookmark[] = [];
      snapshot.forEach((doc) => {
        bks.push({ id: doc.id, ...doc.data() } as Bookmark);
      });
      bks.sort((a, b) => a.title.localeCompare(b.title));
      setBookmarks(bks);
    });
    return () => unsubscribe();
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle || !newUrl) return;
    let formattedUrl = newUrl;
    if (!/^https?:\/\//i.test(formattedUrl)) formattedUrl = 'https://' + formattedUrl;
    try {
      await addDoc(collection(db, 'bookmarks'), {
        uid: user.uid, title: newTitle, url: formattedUrl, createdAt: serverTimestamp()
      });
      setNewTitle(''); setNewUrl('');
    } catch (error) { console.error(error); }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try { await deleteDoc(doc(db, 'bookmarks', id)); } catch (error) { console.error(error); }
  };

  return (
    <div className="bg-[#0a1120] border border-blue-500/30 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[400px]">
      <div className="bg-[#0f172a] p-3 border-b border-blue-500/30 flex items-center justify-between">
        <h2 className="text-[#93c5fd] font-mono text-sm uppercase tracking-widest">System Directory</h2>
        <button onClick={onClose} className="text-blue-500/50 hover:text-[#93c5fd] transition-colors">
          <X size={16} />
        </button>
      </div>
      
      {user ? (
        <>
          <div className="p-3 border-b border-blue-500/20 bg-black/20">
            <form onSubmit={handleAdd} className="flex flex-col gap-2">
              <input type="text" placeholder="TITLE (e.g. Firebase)" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="bg-[#050b14] border border-blue-500/30 text-[#93c5fd] font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 transition-colors" required />
              <div className="flex gap-2">
                <input type="text" placeholder="URL" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} className="flex-1 bg-[#050b14] border border-blue-500/30 text-[#93c5fd] font-mono text-xs p-2 rounded focus:outline-none focus:border-blue-500 transition-colors" required />
                <button type="submit" className="bg-blue-500/10 border border-blue-500/30 text-[#93c5fd] hover:bg-blue-500/20 rounded p-2 transition-colors">
                  <Plus size={14} />
                </button>
              </div>
            </form>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {bookmarks.map((bookmark) => (
              <div key={bookmark.id} className="group flex items-center justify-between p-2 rounded hover:bg-blue-500/10 transition-colors">
                <a href={bookmark.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 pr-2 flex items-center gap-2">
                  <ExternalLink size={12} className="text-blue-500/50" />
                  <span className="text-[#93c5fd] font-mono text-xs truncate">{bookmark.title}</span>
                </a>
                <button onClick={() => handleDelete(bookmark.id)} className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-500/20 rounded transition-all">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            {bookmarks.length === 0 && <div className="text-center text-blue-500/30 font-mono text-xs mt-4">NO LINKS FOUND</div>}
          </div>
        </>
      ) : (
        <div className="p-6 text-center text-blue-500/50 font-mono text-xs">CONNECT TO ACCESS DIRECTORY</div>
      )}
    </div>
  );
}
