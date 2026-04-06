import { useEffect } from 'react';
import { signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { useAppStore } from '../store';
import { LogIn, LogOut } from 'lucide-react';

export function Auth() {
  const { user, isAuthReady, setUser, setAuthReady } = useAppStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Check if user exists in Firestore, if not create
        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          try {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email,
              role: 'user',
              createdAt: serverTimestamp()
            });
          } catch (error) {
            console.error("Error creating user document:", error);
          }
        }
      }
      
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [setUser, setAuthReady]);

  const handleLogin = async () => {
    try {
      // Use redirect for mobile/touch devices, popup for desktop
      if (window.innerWidth < 768 || 'ontouchstart' in window) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (!isAuthReady) {
    return <div className="text-blue-500 font-mono text-sm animate-pulse">INITIALIZING...</div>;
  }

  return (
    <div className="flex items-center gap-4">
      {user ? (
        <div className="flex items-center gap-3">
          <div className="text-blue-400 font-mono text-xs hidden sm:block">
            USR: {user.email?.split('@')[0]}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-blue-500/30 text-blue-500 hover:bg-blue-500/10 hover:border-blue-500 transition-colors rounded text-xs font-mono uppercase tracking-wider"
          >
            <LogOut size={14} />
            Disconnect
          </button>
        </div>
      ) : (
        <button
          onClick={handleLogin}
          className="flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-blue-500/30 text-blue-500 hover:bg-blue-500/10 hover:border-blue-500 transition-colors rounded text-xs font-mono uppercase tracking-wider"
        >
          <LogIn size={14} />
          Connect
        </button>
      )}
    </div>
  );
}
