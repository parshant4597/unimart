import axios from 'axios';

const API_ORIGIN = import.meta.env.VITE_BASE_URL;

// Adds the login token to every request to our own API (never to other sites)
axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token && API_ORIGIN && config.url?.startsWith(API_ORIGIN)) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// 401 = token missing/expired -> log out and go to login.
// 403 "verify your email" -> go to the OTP page.
axios.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const message = error.response?.data?.message || '';
        const path = window.location.pathname;

        if (status === 401 && !['/login', '/register'].includes(path)) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('expiryTime');
            window.location.replace('/login');
        } else if (status === 403 && /verify your email/i.test(message) && path !== '/verifymail') {
            window.location.replace('/verifymail');
        }
        return Promise.reject(error);
    }
);
