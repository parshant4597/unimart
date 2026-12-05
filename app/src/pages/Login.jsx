import React, { useContext, useState } from "react";
import InputVal from "../components/General/InputVal";
import { Link, useNavigate } from "react-router-dom";
import ErrorPop from "../components/General/ErrorPop";
import axios from "axios";
import Loading from "../components/General/Loading";
import { UserDataContext } from "../context/UserContext";
import AuthLayout from "../components/General/AuthLayout";
import { AiOutlineUser, AiOutlineLock } from "react-icons/ai";

const Login = () => {
  const { setUser } = useContext(UserDataContext);
  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const loginHandler = async (e) => {
    e?.preventDefault();
    setError("");

    if (!credential || !password) {
      setError("All fields are required.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/login`, { credential, password });
      const loggedInUser = res.data.user;

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(loggedInUser));
      localStorage.setItem("expiryTime", new Date().getTime() + 1000 * 60 * 60 * 24); // 1 day, same as the JWT
      setUser(loggedInUser);

      if (!loggedInUser?.isEmailVerified) {
        // Email not verified yet: send a fresh OTP and go to the OTP page.
        // A 429 (cooldown) just means a code was sent a moment ago, so still go ahead.
        try {
          await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/send-otp`, { email: loggedInUser.email });
        } catch (otpError) {
          if (otpError.response?.status !== 429) {
            console.error("OTP sending failed:", otpError.response?.data || otpError);
          }
        }
        return navigate("/verifymail");
      }

      return navigate("/");
    } catch (error) {
      setError(error.response?.data?.message || "An error occurred during login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back 👋" subtitle="Sign in with your SID or email to continue.">
      <form onSubmit={loginHandler} noValidate>
        <InputVal
          value={credential}
          onChange={(e) => setCredential(e.target.value)}
          fieldVal="SID or Email"
          placeholder="e.g. 22104001 or you@college.edu"
          autoComplete="username"
          icon={AiOutlineUser}
          type="text"
        />
        <InputVal
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          fieldVal="Password"
          placeholder="Your password"
          autoComplete="current-password"
          icon={AiOutlineLock}
          type="password"
        />
        {error && <ErrorPop text={error} />}
        <button type="submit" disabled={loading} className="btn-primary w-full mt-4 text-lg">
          {loading ? <Loading size="sm" light /> : "Sign in"}
        </button>
      </form>
      <p className="text-center text-gray-600 mt-6">
        New to UniMart?
        <Link to="/register" className="text-brand font-semibold ml-1 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
