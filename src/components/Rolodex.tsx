import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { Plus, Trash2, ExternalLink, Search } from 'lucide-react';

interface Bookmark {
  id: string;
  title: string;
  url: string;
  description?: string;
}

export function Rolodex() {
  const { user } = useAppStore();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user) {
      setBookmarks([]);
      return;
    }

    const q = query(collection(db, 'bookmarks'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bks: Bookmark[] = [];
      snapshot.forEach((doc) => {
        bks.push({ id: doc.id, ...doc.data() } as Bookmark);
      });
      // Sort client side for simplicity
      bks.sort((a, b) => a.title.localeCompare(b.title));
      setBookmarks(bks);
    }, (error) => {
      console.error("Error fetching bookmarks:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle || !newUrl) return;

    let formattedUrl = newUrl;
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    try {
      await addDoc(collection(db, 'bookmarks'), {
        uid: user.uid,
        title: newTitle,
        url: formattedUrl,
        createdAt: serverTimestamp()
      });
      setNewTitle('');
      setNewUrl('');
    } catch (error) {
      console.error("Error adding bookmark:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'bookmarks', id));
    } catch (error) {
      console.error("Error deleting bookmark:", error);
    }
  };

  const filteredBookmarks = bookmarks.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) || 
    b.url.toLowerCase().includes(search.toLowerCase())
  );

  if (!user) {
    return (
      <div className="h-full flex items-center justify-center text-green-500/50 font-mono text-sm p-4 text-center border border-[#333] bg-black/40 rounded">
        CONNECT TO ACCESS ROLODEX
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col border border-[#333] bg-black/40 rounded overflow-hidden">
      <div className="bg-[#1a1a1a] p-2 border-b border-[#333] flex items-center justify-between">
        <h2 className="text-green-500 font-mono text-sm uppercase tracking-widest">Rolodex</h2>
        <div className="text-[10px] text-green-500/50 font-mono">{bookmarks.length} ENTRIES</div>
      </div>

      <div className="p-3 border-b border-[#333] bg-black/60">
        <form onSubmit={handleAdd} className="flex flex-col gap-2">
          <input
            type="text"
            placeholder="TITLE"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="bg-black border border-[#333] text-green-400 font-mono text-xs p-1.5 focus:outline-none focus:border-green-500"
            required
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="URL"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              className="flex-1 bg-black border border-[#333] text-green-400 font-mono text-xs p-1.5 focus:outline-none focus:border-green-500"
              required
            />
            <button
              type="submit"
              className="bg-[#1a1a1a] border border-[#333] text-green-500 hover:bg-green-500/20 hover:border-green-500 p-1.5 transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
        </form>
      </div>

      <div className="p-2 border-b border-[#333] bg-black/40 flex items-center gap-2">
        <Search size={12} className="text-green-500/50" />
        <input
          type="text"
          placeholder="SEARCH..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-green-400 font-mono text-xs w-full focus:outline-none placeholder-green-500/30"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
        {filteredBookmarks.map((bookmark) => (
          <div key={bookmark.id} className="group flex items-center justify-between p-2 bg-[#1a1a1a] border border-[#333] hover:border-green-500/50 transition-colors">
            <div className="flex-1 min-w-0 pr-2">
              <div className="text-green-400 font-mono text-xs truncate">{bookmark.title}</div>
              <div className="text-green-500/50 font-mono text-[10px] truncate">{bookmark.url}</div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <a
                href={bookmark.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-green-500 hover:bg-green-500/20 rounded"
              >
                <ExternalLink size={12} />
              </a>
              <button
                onClick={() => handleDelete(bookmark.id)}
                className="p-1 text-red-500 hover:bg-red-500/20 rounded"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
        {filteredBookmarks.length === 0 && (
          <div className="text-center text-green-500/30 font-mono text-xs mt-4">
            NO ENTRIES FOUND
          </div>
        )}
      </div>
    </div>
  );
}
