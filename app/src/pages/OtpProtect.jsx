import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserDataContext } from '../context/UserContext';

// Lets the page render only for a logged-in user whose email is verified
const OTPprotect = ({ children }) => {
  const { user } = useContext(UserDataContext);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const isVerified = Boolean(user?.isEmailVerified);

  useEffect(() => {
    if (!token || !user) {
      navigate('/login');
    } else if (!isVerified) {
      navigate('/verifymail');
    }
  }, [token, user, isVerified, navigate]);

  return token && isVerified ? <>{children}</> : null;
};

export default OTPprotect;
