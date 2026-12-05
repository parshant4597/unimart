import React, { useContext, useEffect, useMemo, useState } from "react";
import { FaArrowLeftLong, FaAngleRight } from "react-icons/fa6";
import { FiSearch } from "react-icons/fi";
import { BiFoodMenu } from "react-icons/bi";
import Item from "../components/Restaurant/Item";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { UserDataContext } from '../context/UserContext'
import { Skeleton } from "../components/UI/Skeleton";
import EmptyState from "../components/UI/EmptyState";
import { toast } from "../components/UI/toast";

const idOf = (p) => p?._id || p;

const Restaurant = () => {
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState({ items: [], totalPrice: 0 });
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(UserDataContext);

  const updateCart = async (path, productId) => {
    setBusyId(productId);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/${path}`, { userId: user._id, productId });
      setCart(data.cart);
      if (path === 'add') toast.success("Added to cart");
    } catch (error) {
      const msg = error?.response?.data?.message || "Could not update the cart.";
      if (path === 'add' && msg.includes("another shop")) {
        if (window.confirm(`${msg}\n\nClear the cart now?`)) {
          const { data } = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/clear`, { userId: user._id });
          setCart(data.cart || { items: [], totalPrice: 0 });
          setBusyId(null);
          return updateCart('add', productId);
        }
      } else toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_PRODUCT_BASE_URL}/${shopId}`);
        setItems(response.data.products || []);
        setShopName(response.data.shopName);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    const fetchCart = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_CART_BASE_URL}/getcart/${user._id}`);
        setCart(response.data);
      } catch {
        // no cart yet
      }
    };
    fetchCart();
    if (shopId) fetchProducts();
  }, [shopId]);

  const qtyOf = (id) => cart?.items?.find((c) => idOf(c.productId) === id)?.quantity || 0;
  const totalQty = (cart?.items || []).reduce((n, c) => n + c.quantity, 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) =>
      (!vegOnly || i.isVeg) &&
      (!q || i.productName?.toLowerCase().includes(q) || i.desc?.toLowerCase().includes(q)));
  }, [items, query, vegOnly]);

  return (
    <div className="min-h-screen text-gray-800">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="mx-auto lg:max-w-6xl flex items-center gap-4 px-4 lg:px-10 py-3">
          <button onClick={() => navigate("/")} aria-label="Back" className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
            <FaArrowLeftLong size={18} />
          </button>
          {loading ? <Skeleton className="h-6 w-40" /> : <p className="text-xl font-bold text-black truncate">{shopName}</p>}
        </div>
      </header>

      <main className="page !pt-4 !pb-32">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h1 className="text-xl font-bold">Menu {!loading && <span className="text-gray-400 font-medium text-base">({visible.length})</span>}</h1>
          <div className="flex items-center gap-3">
            <label className="relative flex-1 sm:w-64">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" className="input pl-9 py-2.5" />
            </label>
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`shrink-0 flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors
                ${vegOnly ? 'bg-green-50 border-green-500 text-green-700' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
            >
              <span className={`relative w-8 h-4 rounded-full transition-colors ${vegOnly ? 'bg-green-500' : 'bg-gray-300'}`}>
                <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${vegOnly ? 'left-[18px]' : 'left-0.5'}`} />
              </span>
              Veg only
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState icon={BiFoodMenu} title={items.length ? "Nothing matches" : "Menu coming soon"} text={items.length ? "Try another search or turn off Veg only." : "This shop has not added any dishes yet."} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {visible.map((item, i) => (
              <Item
                key={item._id}
                cartQty={qtyOf(item._id)}
                busy={busyId === item._id}
                onAddToCart={() => updateCart('add', item._id)}
                onRemoveFromCart={() => updateCart('remove', item._id)}
                options={true}
                itemName={item?.productName}
                itemDesc={item?.desc}
                itemImage={item?.productImg}
                isVeg={item?.isVeg}
                itemPrice={item?.price}
                style={{ animationDelay: `${i * 40}ms`, animationFillMode: "both" }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Cart bar: slides in once something is in the cart */}
      <footer className={`fixed bottom-0 left-0 right-0 lg:left-64 z-30 p-4 transition-all duration-300
        ${totalQty > 0 ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'}`}>
        <div className="mx-auto lg:max-w-3xl bg-brand text-white rounded-2xl shadow-lift px-5 py-3 flex items-center justify-between">
          <div>
            <p className="font-semibold">{totalQty} item{totalQty === 1 ? '' : 's'} added</p>
            <p className="text-sm text-white/80">₹{cart?.totalPrice || 0} + delivery</p>
          </div>
          <button
            className="bg-white text-brand font-semibold px-4 py-2 rounded-xl flex items-center gap-2 hover:gap-3 transition-all active:scale-95"
            onClick={() => navigate("/cart", { state: { restaurantId: shopId } })}
          >
            View cart <FaAngleRight size={14} />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default Restaurant;
