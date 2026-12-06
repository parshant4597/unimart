import { useContext, useEffect, useMemo, useState } from "react";
import Restaurant from "../components/HomePage/Restaurant";
import axios from 'axios'
import { SocketContext } from '../context/SocketContext.jsx';
import { Link, useNavigate } from 'react-router-dom';
import ShopLiveOrder from "../components/HomePage/ShopLiveOrder.jsx";
import { UserDataContext } from '../context/UserContext.jsx'
import printingPhoto from '../assets/printer.avif'
import ShopPrintOrders from "../components/HomePage/ShopPrintOrders.jsx";
import useLiveRefresh from "../hooks/useLiveRefresh.js";
import { CardSkeleton } from "../components/UI/Skeleton.jsx";
import EmptyState from "../components/UI/EmptyState.jsx";
import { FiSearch, FiArrowRight } from "react-icons/fi";
import { MdStorefront } from "react-icons/md";
import { IoBagCheckOutline } from "react-icons/io5";

const HERO = "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Good_Food_Display_-_NCI_Visuals_Online.jpg/1280px-Good_Food_Display_-_NCI_Visuals_Online.jpg";

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

function HomePage() {
  const [restaurants, setRestaurants] = useState([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [shopOrders, setShopOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [query, setQuery] = useState("");

  const { user } = useContext(UserDataContext);
  const { socket } = useContext(SocketContext);
  const navigate = useNavigate();
  const shopType = user?.shopType;
  const firstName = user?.name?.split(" ")[0] || "";

  useEffect(() => {
    if (user?.role === 'Admin') navigate('/admininsights');
  }, [user?.role]);

  const sortOrders = (orders = []) =>
    [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const getShopOrders = async () => {
    if (user?.role !== "Shopkeeper") return setLoadingOrders(false);
    try {
      const url = user?.shopType === "print"
        ? `${import.meta.env.VITE_SHOP_BASE_URL}/get-print-orders/${user?._id}`
        : `${import.meta.env.VITE_USER_BASE_URL}/orders/${user?._id}`;
      const res = await axios.get(url);
      setShopOrders(sortOrders(res.data.orders));
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingOrders(false);
    }
  };

  const getShops = async () => {
    if (user?.role !== "Student") return setLoadingShops(false);
    try {
      const response = await axios.get(`${import.meta.env.VITE_SHOP_BASE_URL}/get-shops`);
      setRestaurants(response.data.shops.filter((shop) => shop?.shopType === "food"));
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingShops(false);
    }
  };

  useEffect(() => {
    getShops();
    getShopOrders();
  }, [user?._id]);

  useLiveRefresh(() => { getShops(); getShopOrders(); });

  useEffect(() => {
    // App.jsx already joins the socket with the login token
    const onAccepted = () => {
      if (user?.role === "Shopkeeper") getShopOrders();
    };
    socket.on("order-accepted", onAccepted);
    return () => socket.off("order-accepted", onAccepted);
  }, [user?._id]);

  const visibleShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? restaurants.filter((r) => r.shopName?.toLowerCase().includes(q)) : restaurants;
  }, [restaurants, query]);

  if (!user) return null;

  /* ---------------- Student ---------------- */
  if (user.role === "Student") {
    return (
      <div className="page">
        {/* Greeting */}
        <header className="flex justify-between items-center mb-5">
          <div>
            <p className="text-gray-500">{greeting()}, {firstName} 👋</p>
            <h1 className="page-title">What are you craving today?</h1>
          </div>
          <Link to="/userpage" className="lg:hidden w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-brand to-orange-400 text-white font-bold flex items-center justify-center">
            {user?.name?.[0]}
          </Link>
        </header>

        {/* Hero + Print promo */}
        <div className="grid gap-4 lg:grid-cols-3 mb-8">
          <section className="relative lg:col-span-2 h-48 lg:h-60 rounded-3xl overflow-hidden shadow-card group">
            <img src={HERO} alt="Fresh food" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-5 lg:p-8 text-white">
              <span className="text-xs uppercase tracking-wider bg-brand w-fit px-2 py-1 rounded-md mb-2">Campus delivery</span>
              <h2 className="text-2xl lg:text-4xl font-bold leading-tight">Hot food from your<br className="hidden sm:block" /> campus, no queue.</h2>
              <p className="text-white/80 text-sm lg:text-base mt-1">Order now, a friend picks it up on the way.</p>
            </div>
          </section>

          <Link to="/pdf" className="card-hover group relative overflow-hidden rounded-3xl bg-[#292420] text-white p-5 flex lg:flex-col justify-between items-center lg:items-start h-32 lg:h-60">
            <span className="flex flex-col z-10">
              <span className="text-xs text-yellow-500 font-semibold uppercase tracking-wider">Introducing</span>
              <span className="text-2xl lg:text-3xl text-yellow-400 font-bold">Print on Demand</span>
              <span className="text-sm text-yellow-500/90 mt-1">Choose, upload, submit, collect!</span>
              <span className="hidden lg:inline-flex items-center gap-1 mt-4 text-sm font-semibold text-white group-hover:gap-2 transition-all">
                Start printing <FiArrowRight />
              </span>
            </span>
            <img className="h-24 lg:h-32 lg:absolute lg:right-2 lg:bottom-2 transition-transform group-hover:scale-110 group-hover:-rotate-3" src={printingPhoto} alt="" />
          </Link>
        </div>

        {/* Shops */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold">
            Places to eat {!loadingShops && <span className="text-gray-400 font-medium text-base">({visibleShops.length})</span>}
          </h2>
          <label className="relative sm:w-72">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shops"
              className="input pl-9 py-2.5"
            />
          </label>
        </section>

        {loadingShops ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : visibleShops.length === 0 ? (
          <EmptyState
            icon={MdStorefront}
            title={query ? "No shop matches that" : "No shops open yet"}
            text={query ? "Try a different name." : "Shops will show up here once they are approved."}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleShops.map((restaurant, i) => (
              <Restaurant
                key={restaurant._id}
                restaurantId={restaurant._id}
                restaurantImage={restaurant.shopImage}
                restaurantName={restaurant.shopName}
                rating={4.4}
                style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ---------------- Shopkeeper ---------------- */
  return (
    <div className="page">
      <header className="flex justify-between items-center mb-6">
        <div>
          <p className="text-gray-500">{greeting()}, {firstName} 👋</p>
          <h1 className="page-title">Live orders</h1>
        </div>
        <Link to="/userpage" className="lg:hidden w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-brand to-orange-400 text-white font-bold flex items-center justify-center">
          {user?.name?.[0]}
        </Link>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-sm text-gray-500">Open orders</p>
          <p className="text-2xl font-bold">{loadingOrders ? "–" : shopOrders.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Shop type</p>
          <p className="text-2xl font-bold capitalize">{shopType}</p>
        </div>
      </div>

      {shopType !== "print" && (
        <div className="flex flex-wrap gap-2 text-sm mb-4">
          <span className="inline-flex items-center gap-2 bg-orange-50 text-orange-700 py-1 px-3 rounded-full"><span className="w-2 h-2 rounded-full bg-orange-500" />To be prepared</span>
          <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 py-1 px-3 rounded-full"><span className="w-2 h-2 rounded-full bg-green-500" />Ready for pickup</span>
        </div>
      )}

      {loadingOrders ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <CardSkeleton key={i} />)}
        </div>
      ) : shopOrders.length ? (
        shopType === "print"
          ? <ShopPrintOrders sortedOrders={shopOrders} user={user} />
          : <ShopLiveOrder sortedOrders={shopOrders} user={user} />
      ) : (
        <EmptyState icon={IoBagCheckOutline} title="No orders right now" text="New orders appear here the moment a student places them." />
      )}
    </div>
  );
}

export default HomePage;
