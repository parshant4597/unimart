import React, { useContext, useState } from "react";
import InputVal from '../components/General/InputVal.jsx';
import Loading from '../components/General/Loading.jsx';
import ErrorPop from '../components/General/ErrorPop.jsx';
import { useNavigate } from "react-router-dom";
import { FaArrowLeftLong } from "react-icons/fa6";
import { FiPhone, FiMapPin } from "react-icons/fi";
import axios from 'axios';
import { UserDataContext } from '../context/UserContext.jsx'
import { toast } from "../components/UI/toast.jsx";

function UserProfile() {
  const { user, setUser } = useContext(UserDataContext);
  const [address, setAddress] = useState(user?.address || "");
  const [phone, setPhone] = useState(user?.phone ? String(user.phone) : "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const changed = address !== (user?.address || "") || phone !== (user?.phone ? String(user.phone) : "");

  const saveProfile = async (e) => {
    e.preventDefault();
    if (phone && phone.length !== 10) return setError("Phone number must be 10 digits.");
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/edit`, {
        userId: user?._id,
        address,
        phone,
      });
      setUser(res?.data?.user);
      toast.success("Profile saved");
      navigate('/userpage');
    } catch (error) {
      setError(error?.response?.data?.message || "Something went wrong!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page max-w-xl">
      <header className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/userpage')} aria-label="Back" className="w-10 h-10 shrink-0 rounded-full bg-white shadow-card hover:bg-gray-100 flex items-center justify-center transition-colors">
          <FaArrowLeftLong />
        </button>
        <div>
          <h1 className="page-title">Edit profile</h1>
          <p className="text-sm text-gray-500">You can change your phone number and address.</p>
        </div>
      </header>

      <form onSubmit={saveProfile} className="card p-6 space-y-1">
        <InputVal
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
          fieldVal="Phone"
          type="tel"
          value={phone}
          placeholder="10-digit mobile number"
          icon={FiPhone}
        />
        {user?.role === "Student" && (
          <InputVal
            onChange={(e) => setAddress(e.target.value)}
            fieldVal="Address"
            type="text"
            value={address}
            placeholder="Hostel, room number"
            icon={FiMapPin}
          />
        )}
        {error && <div className="pt-2"><ErrorPop text={error} /></div>}
        <div className="pt-4">
          <button type="submit" disabled={loading || !changed} className="btn-primary w-full text-lg">
            {loading ? <Loading size="sm" light /> : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default UserProfile;
