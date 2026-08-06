import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCustomerProfile, getHospitalProfile } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userType, setUserType] = useState(() => localStorage.getItem('ammacare_user_type') || null);
  const [token, setToken] = useState(() => localStorage.getItem('ammacare_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('ammacare_token');
      const storedType = localStorage.getItem('ammacare_user_type');

      if (storedToken && storedType) {
        try {
          if (storedType === 'customer') {
            const res = await getCustomerProfile();
            setUser(res.data.customer);
            setUserType('customer');
          } else if (storedType === 'hospital') {
            const res = await getHospitalProfile();
            setUser(res.data.user);
            setUserType('hospital');
          }
        } catch (err) {
          console.error('Token validation failed:', err);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const loginCustomerSuccess = (jwtToken, customerData) => {
    localStorage.setItem('ammacare_token', jwtToken);
    localStorage.setItem('ammacare_user_type', 'customer');
    setToken(jwtToken);
    setUser(customerData);
    setUserType('customer');
  };

  const loginHospitalSuccess = (jwtToken, hospitalUserData) => {
    localStorage.setItem('ammacare_token', jwtToken);
    localStorage.setItem('ammacare_user_type', 'hospital');
    setToken(jwtToken);
    setUser(hospitalUserData);
    setUserType('hospital');
  };

  const logout = () => {
    localStorage.removeItem('ammacare_token');
    localStorage.removeItem('ammacare_user_type');
    setToken(null);
    setUser(null);
    setUserType(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userType,
        token,
        loading,
        loginCustomerSuccess,
        loginHospitalSuccess,
        logout,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
