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
  serverError: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setServerError(false);

      try {
        if (!firebaseUser || !firebaseUser.emailVerified) {
          setUser(null);
          setBackendUser(null);
          localStorage.removeItem("ercp_token");
          return;
        }

        const token = await firebaseUser.getIdToken();
        localStorage.setItem("ercp_token", token);

        const response = await api.get("/auth/me", { timeout: 90000 });

        setUser(firebaseUser);
        setBackendUser(response.data.user);
      } catch (error) {
        console.error("Authentication session error:", error);
        setUser(null);
        setBackendUser(null);
        localStorage.removeItem("ercp_token");

        // No response or a 5xx means the backend is down, not a bad login.
        const status = (error as { status?: number }).status;
        setServerError(!status || status >= 500);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, backendUser, serverError }}>
      {children}
    </AuthContext.Provider>
  );
}