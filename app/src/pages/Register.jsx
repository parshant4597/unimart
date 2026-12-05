import React, { useContext, useState, useEffect } from "react";
import InputVal from "../components/General/InputVal";
import { Link, useNavigate, useLocation } from "react-router-dom";
import ErrorPop from "../components/General/ErrorPop";
import axios from "axios";
import Loading from "../components/General/Loading";
import { UserDataContext } from '../context/UserContext';
import AuthLayout from '../components/General/AuthLayout';
import { PiStudent } from 'react-icons/pi';
import { MdStorefront } from 'react-icons/md';

const Register = () => {
  const [isShopkeeper, setIsShopkeeper] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sid, setSID] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [referalCode, setReferalCode] = useState("");
  const [referDisable, setReferDisable] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");

  const { setUser } = useContext(UserDataContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Extract referral code from URL when component loads
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const referal = params.get("referal");
    if (referal) {
      setReferalCode(referal);
      setReferDisable(true);
    };
  }, [location]);


  const registerHandler = async (e) => {
    e.preventDefault();
    setError("");

    if (!password || !email || !name || !phone || !address) {
      setError("All fields are required.");
      return;
    }

    function isValidEmail(email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    }

    if (!isValidEmail(email)) {
      setError("Email entered is invalid.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    function isValidPhoneNumber(phone) {
      const phoneRegex = /^[0-9]{10}$/;
      return phoneRegex.test(phone);
    }

    if (!isValidPhoneNumber(phone)) {
      setError("Phone number entered is invalid.");
      return;
    }

    if (!isShopkeeper && (!sid || sid.length !== 8)) {
      setError("SID entered is invalid.");
      return;
    }

    try {
      setLoading(true);
      const userPayload = isShopkeeper
        ? { email, phone, address, password, name, role: "Shopkeeper", referalCode }
        : { email, phone, address, password, sid, name, role: "Student", referalCode };

      // console.log("User Payload:", userPayload);



      const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/register`, userPayload);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("expiryTime", new Date().getTime() + 1000 * 60 * 60 * 24); // 1 day, same as the JWT
      setUser(res.data.user);

      // Send the OTP. If it fails, the OTP page has a "Resend" button, so still go there.
      try {
        await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/send-otp`, { email: res.data.user.email });
      } catch (otpError) {
        console.error("OTP sending failed:", otpError.response?.data || otpError);
      }

      navigate("/verifymail");
    } catch (error) {
      // console.log("Error Response:", error?.response);


      setError(error?.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const roleBtn = (active) =>
    `flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
      active ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"
    }`;

  return (
    <AuthLayout title="Create your account" subtitle="Join UniMart in under a minute.">
      {/* Student / Shopkeeper switch */}
      <div className="flex bg-gray-100 rounded-xl p-1 mb-6" role="tablist">
        <button type="button" role="tab" aria-selected={!isShopkeeper} onClick={() => setIsShopkeeper(false)} className={roleBtn(!isShopkeeper)}>
          <PiStudent className="text-lg" /> Student
        </button>
        <button type="button" role="tab" aria-selected={isShopkeeper} onClick={() => setIsShopkeeper(true)} className={roleBtn(isShopkeeper)}>
          <MdStorefront className="text-lg" /> Shopkeeper
        </button>
      </div>

      <form onSubmit={registerHandler} noValidate>
        <div className="grid sm:grid-cols-2 gap-x-4">
          <InputVal value={name} onChange={(e) => setName(e.target.value)} fieldVal="Full name" placeholder="Your name" autoComplete="name" type="text" />
          {!isShopkeeper ? (
            <InputVal value={sid} onChange={(e) => setSID(e.target.value.replace(/\D/g, ""))} fieldVal="SID" placeholder="8-digit student ID" max={8} type="text" />
          ) : (
            <InputVal value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} fieldVal="Phone" placeholder="10-digit number" max={10} autoComplete="tel" type="tel" />
          )}
        </div>
        <InputVal value={email} onChange={(e) => setEmail(e.target.value)} fieldVal="Email" placeholder="you@college.edu" autoComplete="email" type="email" />
        <div className="grid sm:grid-cols-2 gap-x-4">
          {!isShopkeeper && (
            <InputVal value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} fieldVal="Phone" placeholder="10-digit number" max={10} autoComplete="tel" type="tel" />
          )}
          <div className={isShopkeeper ? "sm:col-span-2" : ""}>
            <InputVal value={address} onChange={(e) => setAddress(e.target.value)} fieldVal={isShopkeeper ? "Shop address" : "Hostel / address"} placeholder={isShopkeeper ? "Where is your shop?" : "Hostel and room"} autoComplete="street-address" type="text" />
          </div>
        </div>
        <InputVal value={password} onChange={(e) => setPassword(e.target.value)} fieldVal="Password" placeholder="At least 6 characters" autoComplete="new-password" type="password" />
        {password && (
          <div className="-mt-2 mb-4 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
              <div className={`h-full transition-all duration-300 ${password.length < 6 ? "w-1/4 bg-red-400" : password.length < 10 ? "w-2/3 bg-amber-400" : "w-full bg-green-500"}`} />
            </div>
            <span className="text-xs text-gray-500 w-14 text-right">{password.length < 6 ? "Too short" : password.length < 10 ? "Okay" : "Strong"}</span>
          </div>
        )}
        <InputVal disabled={referDisable} value={referalCode} onChange={(e) => setReferalCode(e.target.value)} fieldVal="Referral code (optional)" placeholder="Got a code from a friend?" type="text" />

        {error && <ErrorPop text={error} />}

        <button type="submit" disabled={loading} className="btn-primary w-full mt-4 text-lg">
          {loading ? <Loading size="sm" light /> : "Create account"}
        </button>
      </form>
      <p className="text-center text-gray-600 mt-6">
        Already have an account?
        <Link to="/login" className="text-brand font-semibold ml-1 hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
