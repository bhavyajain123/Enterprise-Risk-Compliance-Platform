import {
  createContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "../config/firebase";
import { api } from "../services/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  backendUser: any;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);

      try {
        if (!firebaseUser || !firebaseUser.emailVerified) {
          setUser(null);
          setBackendUser(null);
          localStorage.removeItem("ercp_token");
          return;
        }

        const token = await firebaseUser.getIdToken();
        localStorage.setItem("ercp_token", token);

        const response = await api.get("/auth/me");

        setUser(firebaseUser);
        setBackendUser(response.data.user);
      } catch (error) {
        console.error("Authentication session error:", error);
        setUser(null);
        setBackendUser(null);
        localStorage.removeItem("ercp_token");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, backendUser }}>
      {children}
    </AuthContext.Provider>
  );
}