import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserDataContext } from '../context/UserContext';

const UserProtectRoute = ({ children }) => {
  const navigate = useNavigate();
  const { setUser } = useContext(UserDataContext);
  const expiry = Number(localStorage.getItem('expiryTime'));
  const expired = !expiry || new Date().getTime() > expiry;
  const token = expired ? null : localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      // Session over: clear everything and go to login
      localStorage.removeItem('expiryTime');
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      setUser(null);
      navigate('/login');
    }
  }, [token, navigate, setUser]);

  return token ? <>{children}</> : null;
};

export default UserProtectRoute;
