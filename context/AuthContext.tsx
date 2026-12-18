"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithEmailAndPassword, signOut, User, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth, googleProvider, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useRouter, usePathname } from 'next/navigation';
import { Capacitor } from '@capacitor/core';

interface AuthContextType {
  user: User | null;
  userData: any | null;
  userCollection: 'users' | 'admins';
  loading: boolean;
  login: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  logout: (redirectPath?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [userCollection, setUserCollection] = useState<'users' | 'admins'>('users');
  const [loading, setLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Sync AssociateId to LocalStorage for offline/immediate access
  useEffect(() => {
    if (userData?.associateId) {
      localStorage.setItem('cached_associate_id', userData.associateId);
    }
  }, [userData]);

  useEffect(() => {
    setIsClient(true);

    // Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);

          // 1. Check if user is an admin
          const adminRef = doc(db, "admins", firebaseUser.uid);
          const adminSnap = await getDoc(adminRef);

          if (adminSnap.exists()) {
            setUserCollection('admins');
            setUserData(adminSnap.data());
          } else {
            setUserCollection('users');
            // 2. Check if user exists in 'users' collection
            const userRef = doc(db, "users", firebaseUser.uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
              setUserData(userSnap.data());
            } else {
              // 3. New User: Initialize Profile
              await initializeNewUser(firebaseUser);
            }
          }
        } else {
          setUser(null);
          setUserData(null);
          setUserCollection('users');

          // Redirect if needed
          if (pathname !== '/' && !pathname?.includes('/login')) {
            router.push('/login');
          }
        }
      } catch (err) {
        console.error("Auth sync error:", err);
      } finally {
        setLoading(false);
      }
    });

    const initializeNewUser = async (firebaseUser: User) => {
      try {
        // Generate associateId (Find max existing + 1)
        const q = query(collection(db, "users"), orderBy("associateId", "desc"), limit(1));
        const snap = await getDocs(q);
        let nextId = 10001;

        if (!snap.empty) {
          const lastUser = snap.docs[0].data();
          const lastId = parseInt(lastUser.associateId);
          if (!isNaN(lastId)) {
            nextId = lastId + 1;
          }
        }

        const newUser = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || "New User",
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL || "",
          role: "associate",
          associateId: nextId,
          createdAt: new Date().toISOString(),
        };

        await setDoc(doc(db, "users", firebaseUser.uid), newUser);
        setUserData(newUser);
      } catch (err) {
        console.error("Error initializing new user:", err);
      }
    };

    // Initialize Native Google Auth
    if (Capacitor.isNativePlatform()) {
      import('@codetrix-studio/capacitor-google-auth').then(({ GoogleAuth }) => {
        try { GoogleAuth.initialize(); } catch (e) {}
      }).catch(e => console.warn("GoogleAuth plugin not found"));
    }

    return () => unsubscribe();
  }, [pathname, router]);

  const login = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const { GoogleAuth } = await import('@codetrix-studio/capacitor-google-auth');
        const googleUser = await GoogleAuth.signIn();
        if (googleUser?.authentication?.idToken) {
          const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
          await signInWithCredential(auth, credential);
        }
      } else {
        // প্রতিবার অ্যাকাউন্ট বাছাইয়ের তালিকা দেখাবে
        googleProvider.setCustomParameters({ prompt: 'select_account' });
        await signInWithPopup(auth, googleProvider);
      }
    } catch (error: any) {
      if (Capacitor.isNativePlatform()) alert("Login Error: " + error.message);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const logout = async (redirectPath?: string) => {
    await signOut(auth);

    // Google-এর মনে-রাখা অ্যাকাউন্টও সাইন-আউট করা, যাতে পরের লগইনে অ্যাকাউন্টের তালিকা আসে
    if (Capacitor.isNativePlatform()) {
      try {
        const { GoogleAuth } = await import('@codetrix-studio/capacitor-google-auth');
        await GoogleAuth.signOut();
      } catch (e) {
        console.warn('Google signOut failed', e);
      }
    }

    // আগের অ্যাকাউন্টের তথ্য যেন অন্য অ্যাকাউন্টে মিশে না যায়
    try { localStorage.removeItem('cached_associate_id'); } catch (e) {}

    router.push(redirectPath || '/login');
  };

  // Avoid hydration mismatch by rendering a stable background first
  if (!isClient) return <div className="min-h-screen bg-[#001a1a]" suppressHydrationWarning />;

  return (
    <AuthContext.Provider value={{ user, userData, userCollection, loading, login, loginWithEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
