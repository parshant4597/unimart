import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BiCoin, BiLogOut, BiPencil } from "react-icons/bi";
import { FiSearch, FiUserPlus, FiMail, FiPhone, FiMapPin, FiUsers } from "react-icons/fi";
import { MdVerified, MdHourglassTop } from "react-icons/md";
import axios from 'axios';
import FriendCard from "../components/UserPage/FriendCard";
import ErrorPop from "../components/General/ErrorPop"
import ShopLocationCard from "../components/General/ShopLocationCard";
import EmptyState from "../components/UI/EmptyState";
import { toast } from "../components/UI/toast";
import { UserDataContext } from '../context/UserContext'

function UserPage() {
  const { user, setUser } = useContext(UserDataContext);
  const navigate = useNavigate();
  const isStudent = user?.role === "Student";

  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [errortext, setErrorText] = useState('');
  const [tab, setTab] = useState('friends');
  const [accepting, setAccepting] = useState(user?.agreesToDeliver || false);

  const incomingRequests = user?.friendList?.filter((f) => f.status === "Received") || [];
  const sentRequests = user?.friendList?.filter((f) => f.status === "Sent") || [];
  const friends = user?.friendList?.filter((f) => f.status === "Approved") || [];

  useEffect(() => {
    if (!isStudent) return;
    axios.get(`${import.meta.env.VITE_USER_BASE_URL}/all`)
      .then((res) => {
        const students = (res.data.students || []).map((s) => ({ sid: String(s.sid), name: s.name }));
        setAllUsers(students.filter((s) => s.sid !== String(user?.sid)));
      })
      .catch(() => { });
  }, [isStudent]);

  // Open on the incoming tab if someone is waiting
  useEffect(() => {
    if (incomingRequests.length) setTab('incoming');
  }, []);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setInputValue(value);
    setErrorText('');
    const q = value.trim().toLowerCase();
    setSuggestions(q ? allUsers.filter((u) => u.sid.includes(q) || u.name.toLowerCase().includes(q)).slice(0, 6) : []);
  };

  const pick = (sid) => {
    setInputValue(sid);
    setSuggestions([]);
  };

  const friendCall = async (path, sid, okMsg) => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/${path}`, { userId: user?._id, friendSID: sid });
      if (res.data.user) setUser(res.data.user);
      toast.success(okMsg);
      return true;
    } catch (error) {
      const msg = error?.response?.data?.message || 'Something went wrong';
      setErrorText(msg);
      toast.error(msg);
      return false;
    }
  };

  const sendRequest = async (e) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;
    if (await friendCall('send-request', inputValue.trim(), 'Friend request sent')) {
      setInputValue('');
      setSuggestions([]);
      setErrorText('');
      setTab('sent');
    }
  };

  const acceptOrders = async () => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/accept-orders`, { userId: user?._id });
      const on = res.data.user?.agreesToDeliver;
      setAccepting(on);
      setUser((prev) => ({ ...prev, agreesToDeliver: on })); // keep populated friend list
      toast.success(on ? "You'll get delivery requests from shops within 250 m of you" : 'Delivery requests turned off');
      if (on && !navigator.geolocation) toast.error('This browser cannot share location, so you will not get nearby requests.');
    } catch {
      toast.error('Could not update. Try again.');
    }
  };

  const logoutUser = async () => {
    try {
      await axios.get(`${import.meta.env.VITE_USER_BASE_URL}/logout`);
    } catch (error) {
      console.error(error);
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      localStorage.removeItem("expiryTime");
      setUser(null);
      navigate("/login");
    }
  };

  const tabs = [
    ['friends', 'Friends', friends.length],
    ['incoming', 'Requests', incomingRequests.length],
    ['sent', 'Sent', sentRequests.length],
  ];
  const stagger = (i) => ({ animationDelay: `${i * 40}ms`, animationFillMode: 'both' });

  const Detail = ({ icon: Icon, label, value }) => (
    <div className="flex items-center gap-3 py-2">
      <Icon className="text-gray-400 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="font-medium truncate">{value || <span className="text-gray-400">Not added</span>}</p>
      </div>
    </div>
  );

  return (
    <div className="page">
      <h1 className="page-title mb-5">Profile</h1>

      <div className="grid gap-6 lg:grid-cols-5 items-start">
        {/* Profile card */}
        <aside className="lg:col-span-2 lg:sticky lg:top-8 card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-brand via-orange-500 to-amber-400" />
          <div className="px-5 pb-5 -mt-10">
            <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-card">
              <div className="w-full h-full rounded-xl bg-gradient-to-br from-brand to-orange-400 text-white text-3xl font-bold flex items-center justify-center">
                {user?.name?.[0] || "?"}
              </div>
            </div>
            <h2 className="text-2xl font-bold mt-3">{user?.name || "Guest"}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-sm">
              <span className="bg-gray-100 px-2 py-0.5 rounded-full">{user?.role}</span>
              {isStudent && <span className="text-gray-500">SID {user?.sid}</span>}
              {user?.role === "Shopkeeper" && (
                user?.shopId?.verified
                  ? <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full"><MdVerified /> Verified shop</span>
                  : <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full"><MdHourglassTop /> Approval pending</span>
              )}
            </div>

            <div className="mt-4 divide-y divide-gray-100">
              <Detail icon={FiMail} label="Email" value={user?.email} />
              <Detail icon={FiPhone} label="Phone" value={user?.phone} />
              {isStudent && <Detail icon={FiMapPin} label="Address" value={user?.address} />}
            </div>

            {user?.role === "Shopkeeper" && <ShopLocationCard />}

            {isStudent && (
              <button onClick={acceptOrders} className={`mt-4 w-full flex items-center justify-between gap-3 p-3 rounded-xl border-2 transition-colors ${accepting ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <span className="flex items-center gap-3 text-left">
                  <BiCoin size={24} className={accepting ? 'text-green-600' : 'text-gray-400'} />
                  <span>
                    <span className="block font-semibold">Earn coins</span>
                    <span className="text-xs text-gray-500">Get requests from shops within 250 m of you</span>
                  </span>
                </span>
                <span className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${accepting ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${accepting ? 'left-6' : 'left-1'}`} />
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-3 mt-4">
              <Link to="/userpage/profile" className="btn-ghost !px-3"><BiPencil size={18} /> Edit</Link>
              <button onClick={logoutUser} className="btn !px-3 border border-red-200 text-red-600 hover:bg-red-50"><BiLogOut size={18} /> Log out</button>
            </div>
          </div>
        </aside>

        {/* Friends */}
        {isStudent && (
          <section className="lg:col-span-3 space-y-4">
            <form onSubmit={sendRequest} className="card p-5">
              <h2 className="font-bold text-lg mb-1">Add a friend</h2>
              <p className="text-sm text-gray-500 mb-4">Friends can deliver your "friends only" orders.</p>
              <div className="relative">
                <div className="flex gap-2">
                  <label className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={inputValue} onChange={handleInputChange} placeholder="Search by name or SID" className="input pl-9" />
                  </label>
                  <button type="submit" disabled={!inputValue.trim()} className="btn-primary !px-4"><FiUserPlus /> <span className="hidden sm:inline">Send</span></button>
                </div>
                {suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 bg-white shadow-lift border border-gray-100 rounded-xl overflow-hidden z-20 animate-slide-up">
                    {suggestions.map((s) => (
                      <button type="button" key={s.sid} onClick={() => pick(s.sid)} className="w-full text-left px-4 py-2.5 hover:bg-brand-light flex justify-between gap-3">
                        <span className="font-medium">{s.name}</span><span className="text-gray-500 text-sm">{s.sid}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errortext && <div className="mt-3"><ErrorPop text={errortext} /></div>}
            </form>

            <div className="card overflow-hidden">
              <div className="flex border-b border-gray-100">
                {tabs.map(([k, label, n]) => (
                  <button key={k} onClick={() => setTab(k)}
                    className={`relative flex-1 py-3 text-sm font-semibold transition-colors ${tab === k ? 'text-brand' : 'text-gray-500 hover:text-gray-800'}`}>
                    {label}
                    {n > 0 && <span className={`ml-1.5 text-xs px-1.5 rounded-full ${k === 'incoming' ? 'bg-brand text-white' : 'bg-gray-100'}`}>{n}</span>}
                    <span className={`absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-brand transition-transform ${tab === k ? 'scale-x-100' : 'scale-x-0'}`} />
                  </button>
                ))}
              </div>
              <div key={tab} className="divide-y divide-gray-100">
                {tab === 'friends' && (friends.length ? friends.map((f, i) => (
                  <FriendCard key={f?.id?._id || i} style={stagger(i)} reject={() => friendCall('remove-friend', f?.id?.sid, 'Friend removed')} deleteTrue name={f?.id?.name} sid={f?.id?.sid} />
                )) : <EmptyState icon={FiUsers} title="No friends yet" text="Search for a classmate above and send a request." />)}

                {tab === 'incoming' && (incomingRequests.length ? incomingRequests.map((f, i) => (
                  <FriendCard key={f?.id?._id || i} style={stagger(i)} controls name={f?.id?.name} sid={f?.id?.sid}
                    accept={() => friendCall('add-friend', f?.id?.sid, `You and ${f?.id?.name?.split(' ')[0]} are now friends`)}
                    reject={() => friendCall('remove-friend', f?.id?.sid, 'Request declined')} />
                )) : <EmptyState icon={FiUserPlus} title="No pending requests" text="Requests from classmates show up here." />)}

                {tab === 'sent' && (sentRequests.length ? sentRequests.map((f, i) => (
                  <FriendCard key={f?.id?._id || i} style={stagger(i)} pending name={f?.id?.name} sid={f?.id?.sid} />
                )) : <EmptyState icon={FiUserPlus} title="Nothing sent" text="Requests you send wait here until they accept." />)}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default UserPage;
