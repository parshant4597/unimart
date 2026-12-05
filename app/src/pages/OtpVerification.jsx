import React, { useState, useEffect, useRef, useContext } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { UserDataContext } from '../context/UserContext';
import otpImage from '../Images/HomePage/otpImage.png';
import AuthLayout from '../components/General/AuthLayout';
import Loading from '../components/General/Loading';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const OTPPage = () => {
    const { user, setUser } = useContext(UserDataContext);
    const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
    const [timer, setTimer] = useState(RESEND_SECONDS);
    const [alert, setAlert] = useState({ text: '', ok: false });
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);
    const navigate = useNavigate();
    const otpRefs = useRef([]);
    const userEmail = user?.email;
    const token = localStorage.getItem('token');

    // Not logged in -> login page. Already verified -> home.
    useEffect(() => {
        if (!token || !user) navigate('/login');
        else if (user.isEmailVerified) navigate('/');
    }, [token, user, navigate]);

    // Resend countdown
    useEffect(() => {
        if (timer <= 0) return;
        const id = setTimeout(() => setTimer((t) => t - 1), 1000);
        return () => clearTimeout(id);
    }, [timer]);

    useEffect(() => {
        otpRefs.current[0]?.focus();
    }, []);

    const isComplete = otp.every((d) => d !== '');

    // Handles typing, fast typing and phone autofill (several digits arriving in one box at once)
    const handleChange = (e, index) => {
        const digits = e.target.value.replace(/\D/g, '');
        if (!digits) {
            setOtp((prev) => prev.map((d, i) => (i === index ? '' : d)));
            return;
        }
        // If the box already had a digit, the new one is the last character typed
        const incoming = digits.length > 1 && otp[index] && digits.length === 2 ? digits.slice(-1) : digits;
        setOtp((prev) => {
            const next = [...prev];
            for (let i = 0; i < incoming.length && index + i < OTP_LENGTH; i++) next[index + i] = incoming[i];
            return next;
        });
        const nextFocus = Math.min(index + incoming.length, OTP_LENGTH - 1);
        otpRefs.current[nextFocus]?.focus();
    };

    const handleKeyDown = (e, index) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
        if (e.key === 'Enter' && isComplete) handleSubmit();
    };

    const handlePaste = (e) => {
        const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
        if (!digits) return;
        e.preventDefault();
        const next = Array(OTP_LENGTH).fill('').map((_, i) => digits[i] || '');
        setOtp(next);
        otpRefs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
    };

    const handleSubmit = async () => {
        if (!isComplete || submitting) return;
        setSubmitting(true);
        setAlert({ text: '', ok: false });
        try {
            const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/verify-otp`, {
                email: userEmail,
                otp: otp.join(''),
            });
            setAlert({ text: 'Email verified successfully!', ok: true });
            setUser(res.data.user);
            navigate('/');
        } catch (error) {
            setAlert({ text: error?.response?.data?.message || 'Error verifying OTP. Please try again.', ok: false });
            setOtp(Array(OTP_LENGTH).fill(''));
            otpRefs.current[0]?.focus();
        } finally {
            setSubmitting(false);
        }
    };

    const handleResend = async () => {
        if (timer > 0 || resending) return;
        setResending(true);
        setAlert({ text: '', ok: false });
        try {
            const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/send-otp`, { email: userEmail });
            setAlert({ text: 'A new OTP has been sent to your email.', ok: true });
            setTimer(res.data?.cooldown || RESEND_SECONDS);
            setOtp(Array(OTP_LENGTH).fill(''));
        } catch (error) {
            const data = error?.response?.data;
            setAlert({ text: data?.message || 'Could not resend OTP.', ok: false });
            if (data?.retryAfter) setTimer(data.retryAfter);
        } finally {
            setResending(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('expiryTime');
        setUser(null);
        navigate('/login');
    };

    return (
        <AuthLayout>
            <div className="text-center lg:text-left">
                <img src={otpImage} alt="" className="w-40 mx-auto lg:mx-0 mb-4" />
                <h1 className="text-2xl lg:text-3xl font-bold">Check your email</h1>
                <p className="text-gray-500 mt-2">We sent a 6-digit code to</p>
                <p className="font-semibold text-gray-900 break-all mb-8">{userEmail}</p>
            </div>

            <div className="flex justify-between gap-2 mb-5" onPaste={handlePaste}>
                {otp.map((digit, index) => (
                    <input
                        key={index}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-label={`Digit ${index + 1}`}
                        value={digit}
                        onChange={(e) => handleChange(e, index)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        maxLength={OTP_LENGTH}
                        ref={(el) => (otpRefs.current[index] = el)}
                        className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-semibold rounded-xl border-2 outline-none transition-all
                            focus:border-brand focus:ring-4 focus:ring-brand/10
                            ${digit ? 'border-brand/60 bg-brand-light/40 animate-pop' : 'border-gray-200 bg-white'}
                            ${alert.text && !alert.ok ? 'border-red-300' : ''}`}
                    />
                ))}
            </div>

            {alert.text && (
                <p role="status" className={`text-sm mb-4 px-4 py-3 rounded-xl animate-slide-up ${alert.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{alert.text}</p>
            )}

            <button onClick={handleSubmit} disabled={!isComplete || submitting} className="btn-primary w-full text-lg">
                {submitting ? <Loading size="sm" light /> : 'Verify email'}
            </button>

            <div className="text-center text-gray-600 mt-6">
                Didn't get the code?{' '}
                {timer > 0 ? (
                    <span className="inline-flex items-center gap-2 text-gray-500">
                        Resend in
                        <span className="tabular-nums font-semibold text-gray-700">0:{String(timer).padStart(2, '0')}</span>
                    </span>
                ) : (
                    <button onClick={handleResend} disabled={resending} className="text-brand font-semibold hover:underline">
                        {resending ? 'Sending...' : 'Resend code'}
                    </button>
                )}
            </div>
            <p className="text-center mt-2 text-sm text-gray-500">
                Wrong email?{' '}
                <button onClick={handleLogout} className="text-brand font-semibold hover:underline">Log out</button>
            </p>
        </AuthLayout>
    );
};

export default OTPPage;
