import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import api, {
  setAccessToken,
  clearAccessToken,
  refreshAccessToken,
} from "../api/axios";

const AuthContext = createContext(null);

// Deduplicate initial session restore across React StrictMode double-mounts
// so refresh token rotation only executes once per page load.
let restoreSessionPromise = null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async () => {
    const response = await api.get("/me");

    const userData =
      response.data?.data?.user ||
      response.data?.data ||
      response.data?.user;

    if (!userData || !userData.email) {
      throw new Error("User data missing");
    }

    return userData;
  }, []);

  // Restore session after browser refresh
  useEffect(() => {
    let cancelled = false;

    if (!restoreSessionPromise) {
      restoreSessionPromise = (async () => {
        const data = await refreshAccessToken();
        const userData = data?.user?.email
          ? data.user
          : await fetchUserData();
        return { token: data.accessToken, userData };
      })();
    }

    restoreSessionPromise
      .then(({ token, userData }) => {
        if (cancelled) return;
        setAccessToken(token);
        setUser(userData);
      })
      .catch(() => {
        if (cancelled) return;
        clearAccessToken();
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchUserData]);

  // Handle expired sessions
  useEffect(() => {
    const handleSessionExpired = () => {
      restoreSessionPromise = null;
      clearAccessToken();
      setUser(null);
    };

    window.addEventListener("auth:session-expired", handleSessionExpired);

    return () => {
      window.removeEventListener("auth:session-expired", handleSessionExpired);
    };
  }, []);

  // Register user
  const register = async (formData) => {
    const response = await api.post("/reg", formData);

    return response.data;
  };

  // Login user
  const login = async (formData) => {
    restoreSessionPromise = null;
    const response = await api.post("/log", formData);

    const token =
      response.data?.data?.accessToken || response.data?.accessToken;

    if (!token) {
      throw new Error("Access token missing in login response");
    }

    setAccessToken(token);

    const userData =
      response.data?.data?.user?.email
        ? response.data.data.user
        : await fetchUserData();
    setUser(userData);

    return response.data;
  };

  // Logout user
  const logout = async () => {
    restoreSessionPromise = null;
    try {
      await api.post("/logout");
    } finally {
      clearAccessToken();
      setUser(null);
    }
  };

  // Update logged-in user's profile
  const updateProfile = async (payload) => {
    const response = await api.put("/me", payload);
    const updatedUser = response.data?.data;
    if (updatedUser) {
      setUser((prev) => ({ ...prev, ...updatedUser }));
    }
    return updatedUser;
  };

  // Delete logged-in user's account and cascade-delete owned resources
  const deleteAccount = async () => {
    restoreSessionPromise = null;
    await api.delete("/me");
    clearAccessToken();
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    register,
    login,
    logout,
    updateProfile,
    deleteAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
