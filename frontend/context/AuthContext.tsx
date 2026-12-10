
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  continueAsGuest: () => void;
  exitGuestMode: () => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const savedGuestMode =
      sessionStorage.getItem("research-pilot-guest") === "true";

    setIsGuest(savedGuestMode);

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        setIsGuest(false);
        sessionStorage.removeItem("research-pilot-guest");
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  function continueAsGuest() {
    setIsGuest(true);
    sessionStorage.setItem("research-pilot-guest", "true");
  }

  function exitGuestMode() {
    setIsGuest(false);
    sessionStorage.removeItem("research-pilot-guest");
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
    setIsGuest(false);
    sessionStorage.removeItem("research-pilot-guest");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest,
        isAuthenticated: !!user,
        continueAsGuest,
        exitGuestMode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
