
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

import api, {
  setAccessToken,
  clearAccessToken,
} from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    const response = await api.get('/user/me');

    const userData = response.data?.data?.user;

    if (!userData) {
      throw new Error('User data missing');
    }

    setUser(userData);
    return userData;
  }, []);

  // Restore session after browser refresh.
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await api.post('/login');

        const token = response.data?.data?.accessToken;

        if (!token) {
          throw new Error('Access token missing');
        }

        setAccessToken(token);
        await fetchUser();

      } catch {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, [fetchUser]);

  // Handle failed refresh or expired session.
  useEffect(() => {
    const handleSessionExpired = () => {
      clearAccessToken();
      setUser(null);
    };

    window.addEventListener(
      'auth:session-expired',
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        'auth:session-expired',
        handleSessionExpired
      );
    };
  }, []);

  const register = async (formData) => {
    const response = await api.post('/user/reg', formData);

    return response.data;
  };

  const login = async (formData) => {
    const response = await api.post('/user/log', formData);

    const token = response.data?.data?.accessToken;

    if (!token) {
      throw new Error('Access token missing in login response');
    }

    setAccessToken(token);
    await fetchUser();

    return response.data;
  };

  const logout = async () => {
    try {
      await api.post('/user/logout');
    } finally {
      clearAccessToken();
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    register,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
};
