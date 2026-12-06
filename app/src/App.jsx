import { requestRefresh } from './hooks/useLiveRefresh';
import { loadUserFromServer } from './utils/UpdateUser';
import { toast } from './components/UI/toast';
import useDeliveryLocation from './hooks/useDeliveryLocation';
import React, { useEffect, useState, useContext, useRef } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import BottomNav from './components/General/BottomNav.jsx';
import { Toaster } from './components/UI/toast.jsx';
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import HomePage from "./pages/HomePage.jsx";
import Wallet from "./pages/Wallet.jsx";
import CartPage from "./pages/CartPage.jsx";
import Restaurant from "./pages/Restaurant.jsx";
import ShopForm from "./pages/ShopForm.jsx";
import UserProtectRoute from "./pages/UserProtectRoute.jsx";
import MenuShop from "./pages/MenuShop.jsx";
import AddItemsForm from "./pages/AddItemsForm.jsx";
import ShopKeeperWrapper from "./pages/ShopKeeperWrapper.jsx";
import AdminInsights from "./pages/AdminInsights.jsx";
import UserPage from "./pages/UserPage.jsx";
import OrderConfirmScreen from "./pages/OrderConfirmScreen.jsx";
import { SocketContext } from './context/SocketContext.jsx';
import LiveRequest from './pages/LiveRequest.jsx';
import UserProfile from './pages/UserProfile.jsx';
import OrderPageNav from './pages/OrderPageNav.jsx';
import PdfUpload from './pages/PdfUpload.jsx';
import { UserDataContext } from './context/UserContext.jsx'
import OTPPage from './pages/OtpVerification.jsx';
import OtpProtect from './pages/OtpProtect.jsx';

const App = () => {
  const { user, setUser } = useContext(UserDataContext);
  useDeliveryLocation(user?.role === 'Student' && Boolean(user?.agreesToDeliver));
  const navigate = useNavigate();
  const { socket } = useContext(SocketContext);

  useEffect(() => {
    if (!user?._id) return;
    const join = () => socket.emit("join", { token: localStorage.getItem("token") });
    join();
    socket.on("connect", join); // re-register after a reconnect (server restart, network drop)
    return () => socket.off("connect", join);
  }, [user?._id, socket]);

  useEffect(() => {
    // Carry the request data into the page; it mounts after the event has already fired
    const goToLiveRequest = (info) => navigate("/liverequest", { state: { request: info } });
    const updateUser = (data) => data && setUser(data);
    const userEvents = ["friendRequestReceived", "friendDeleted", "friendRequestApproved", "transaction-event-trigger"];

    socket.on("order-request", goToLiveRequest);
    userEvents.forEach((ev) => socket.on(ev, updateUser));

    // Remove listeners on cleanup so they are not added again and again
    return () => {
      socket.off("order-request", goToLiveRequest);
      userEvents.forEach((ev) => socket.off(ev, updateUser));
    };
  }, [socket, navigate, setUser]);

  // Live updates: when an order changes (placed, accepted, ready, on the way, delivered, cancelled)
  // show a toast, reload the balance and tell every open page to reload. A slow timer is the
  // safety net in case a socket message is ever missed.
  const lastStatus = useRef({});
  useEffect(() => {
    if (!user?._id) return;
    // Several events can arrive together (one per order step). Wait a moment and reload once,
    // so the pages and the balance are fetched one time instead of once per event.
    let pending;
    const refreshSoon = () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        requestRefresh();
        loadUserFromServer(user._id, setUser).catch(() => { });
      }, 500);
    };

    const onOrderUpdated = (info) => {
      if (info?.message && lastStatus.current[info.orderId] !== info.status) toast.info(info.message);
      if (info?.orderId) lastStatus.current[info.orderId] = info.status;
      refreshSoon();
    };
    socket.on("order-updated", onOrderUpdated);

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refreshSoon();
    }, 45000);
    window.addEventListener('focus', refreshSoon);

    return () => {
      clearTimeout(pending);
      socket.off("order-updated", onOrderUpdated);
      clearInterval(timer);
      window.removeEventListener('focus', refreshSoon);
    };
  }, [user?._id, socket, setUser]);

  // Where the navigation shows:
  //  - phone bottom bar: only on the main tab pages (other pages have their own bottom bars)
  //  - laptop sidebar: on every logged-in page except full-screen flows
  const { pathname } = useLocation();
  const TAB_PAGES = ['/', '/wallet', '/order', '/userpage', '/editmenu', '/admininsights', '/pdf', '/pdfpage'];
  const FULL_SCREEN = ['/login', '/register', '/verifymail', '/liverequest', '/cart/order', '/shopdetails'];
  const loggedIn = Boolean(user?._id && user?.isEmailVerified && localStorage.getItem('token'));
  const showSidebar = loggedIn && !FULL_SCREEN.includes(pathname);
  const showBottomBar = loggedIn && TAB_PAGES.includes(pathname);

  return (
    <div className={`min-h-screen w-full ${showSidebar ? 'lg:pl-64' : ''}`}>
      <Toaster />
      {showSidebar && (
        <div className={showBottomBar ? '' : 'hidden lg:block'}>
          <BottomNav />
        </div>
      )}
      <main className={showSidebar ? 'mx-auto w-full lg:max-w-6xl' : 'w-full'}>
      <Routes>
        <Route path="/" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <HomePage />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/shopdetails" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <ShopForm />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/wallet" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <Wallet />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/cart" element={
          <UserProtectRoute>
            <ShopKeeperWrapper>
              <OtpProtect>
                <CartPage />
              </OtpProtect>
            </ShopKeeperWrapper>
          </UserProtectRoute>
        } />
        <Route path="/admininsights" element={
          <UserProtectRoute>
            <ShopKeeperWrapper>
              <OtpProtect>
                <AdminInsights />
              </OtpProtect>
            </ShopKeeperWrapper>
          </UserProtectRoute>
        } />
        <Route path="/pdfpage" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <PdfUpload />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/:shopId" element={
          <UserProtectRoute>
            <ShopKeeperWrapper>
              <OtpProtect>
                <Restaurant />
              </OtpProtect>
            </ShopKeeperWrapper>
          </UserProtectRoute>
        } />
        <Route path="/editmenu" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <MenuShop />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/editmenu/add" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <AddItemsForm />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/order" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <OrderPageNav />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/userpage" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <UserPage />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/userpage/profile" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <UserProfile />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/cart/order" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <OrderConfirmScreen />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path="/liverequest" element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <LiveRequest />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path='/pdf' element={
          <UserProtectRoute>
            <OtpProtect>
              <ShopKeeperWrapper>
                <PdfUpload />
              </ShopKeeperWrapper>
            </OtpProtect>
          </UserProtectRoute>
        } />
        <Route path='/verifymail' element={
          <OTPPage />
        } />
      </Routes>
      </main>
    </div>
  )
}

export default App
