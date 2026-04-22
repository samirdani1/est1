import React, { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
  setPersistence,
  browserLocalPersistence,
  getAuth,
} from "firebase/auth";
import { initializeApp, getApps } from "firebase/app";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from "firebase/firestore";
import { auth, db, googleProvider } from "../lib/firebase";
import { useSettings } from "./SettingsContext";

interface AdminAccount {
  email: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<void>;
  addAdmin: (email: string, password: string) => Promise<void>;
  removeAdmin: (email: string) => Promise<void>;
  getAdmins: () => Promise<AdminAccount[]>;
  logout: () => Promise<void>;
  updateUserProfile: (displayName: string, photoURL: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

const secondaryConfig = {
  apiKey: "AIzaSyDRlFZwIFCjtilAR_nsdEeixGR3etScw6A",
  authDomain: "estm-2f3a4.firebaseapp.com",
  projectId: "estm-2f3a4",
  storageBucket: "estm-2f3a4.firebasestorage.app",
  messagingSenderId: "344294752267",
  appId: "1:344294752267:web:6639ae02362f375169870e",
};

function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === "secondary");
  if (existing) return getAuth(existing);
  const app = initializeApp(secondaryConfig, "secondary");
  return getAuth(app);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence);
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const email = u.email || "";
        const superAdmin = email.toLowerCase() === settings.adminEmail.toLowerCase();
        setIsSuperAdmin(superAdmin);
        if (superAdmin) {
          setIsAdmin(true);
        } else {
          const adminDoc = await getDoc(doc(db, "admins", email.toLowerCase()));
          setIsAdmin(adminDoc.exists());
        }
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [settings.adminEmail]);

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const email = result.user.email || "";
    if (!email.toLowerCase().endsWith("@edu.umi.ac.ma")) {
      await signOut(auth);
      throw new Error("Seuls les emails @edu.umi.ac.ma sont autorisés.");
    }
  };

  const loginAdmin = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const addAdmin = async (email: string, password: string) => {
    const secondaryAuth = getSecondaryAuth();
    try {
      await createUserWithEmailAndPassword(secondaryAuth, email, password);
    } catch (err: any) {
      if (!err.message?.includes("email-already-in-use")) throw err;
    }
    await setDoc(doc(db, "admins", email.toLowerCase()), {
      email: email.toLowerCase(),
      createdAt: new Date().toISOString(),
    });
  };

  const removeAdmin = async (email: string) => {
    await deleteDoc(doc(db, "admins", email.toLowerCase()));
  };

  const getAdmins = async (): Promise<AdminAccount[]> => {
    const snap = await getDocs(collection(db, "admins"));
    return snap.docs.map((d) => d.data() as AdminAccount);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateUserProfile = async (displayName: string, photoURL: string) => {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName, photoURL });
      setUser({ ...auth.currentUser });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isSuperAdmin,
        loading,
        loginWithGoogle,
        loginAdmin,
        addAdmin,
        removeAdmin,
        getAdmins,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
