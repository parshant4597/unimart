import React, { useState, useEffect, useContext } from "react";
import Item from "../components/Cart/Item";
import { FaArrowLeftLong } from "react-icons/fa6";
import { FiUsers, FiGlobe } from "react-icons/fi";
import { MdOutlineShoppingCart } from "react-icons/md";
import axios from "axios";
import ErrorPop from "../components/General/ErrorPop";
import Loading from "../components/General/Loading";
import EmptyState from "../components/UI/EmptyState";
import { ListSkeleton } from "../components/UI/Skeleton";
import { useLocation, useNavigate } from "react-router-dom";
import { UserDataContext } from '../context/UserContext';

const DELIVERY_RATE = 8; // percent of the item total that goes to the delivery partner (already inside the price)

const CartPage = () => {
  const { user, setUser } = useContext(UserDataContext);
  const [sendToFriends, setSendToFriends] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [totalPrice, setTotalPrice] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const restaurantId = location.state?.restaurantId;

  const payable = totalPrice; // what is taken from the wallet when you place the order
  const notEnough = (user?.coins ?? 0) < payable;

  const orderCart = async () => {
    if (placing) return;
    setPlacing(true);
    setErrorText("");
    try {
      const placed = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order`, {
        userId: user._id,
        comments,
      });
      if (typeof placed?.data?.coins === 'number') setUser((u) => ({ ...u, coins: placed.data.coins })); // balance drops straight away
      // Ask for a delivery person once (it used to be sent twice)
      const sent = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order/request`, {
        orderId: placed?.data?.order?._id,
        sendToFriends,
      });
      navigate('/cart/order', { state: { notified: sent?.data?.notified, orderId: placed?.data?.order?._id } });
    } catch (error) {
      setErrorText(error.response?.data?.message || "An error occurred while processing your order.");
    } finally {
      setPlacing(false);
    }
  };

  useEffect(() => {
    const fetchCart = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_CART_BASE_URL}/getcart/${user._id}`);
        setCartItems(response.data.items || []);
        setTotalPrice(response.data.totalPrice || 0);
      } catch {
        // no cart yet
      } finally {
        setLoading(false);
      }
    };
    fetchCart();
  }, []);

  const back = () => (restaurantId ? navigate(`/${restaurantId}`) : navigate('/'));

  const modeBtn = (active) =>
    `flex-1 flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all
     ${active ? 'border-brand bg-brand-light/60' : 'border-gray-200 bg-white hover:border-gray-300'}`;

  return (
    <div className="page">
      <header className="flex items-center gap-3 mb-6">
        <button onClick={back} aria-label="Back" className="w-10 h-10 rounded-full bg-white shadow-card hover:bg-gray-100 flex items-center justify-center transition-colors">
          <FaArrowLeftLong />
        </button>
        <h1 className="page-title">Checkout</h1>
      </header>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : cartItems.length === 0 ? (
        <EmptyState
          icon={MdOutlineShoppingCart}
          title="Your cart is empty"
          text="Add something tasty from a shop to get started."
          action={<button onClick={() => navigate('/')} className="btn-primary">Browse shops</button>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5 items-start">
          {/* Left: items, delivery choice, note */}
          <div className="lg:col-span-3 space-y-6">
            <section className="card divide-y divide-gray-100">
              {cartItems.map((item) => (
                <Item
                  key={item?._id}
                  ItemImg={item?.productId?.productImg}
                  ItemName={item?.productId?.productName}
                  ItemPrice={item?.price}
                  ItemQty={item?.quantity}
                  isVeg={item?.productId?.isVeg}
                />
              ))}
            </section>

            <section>
              <h2 className="font-semibold mb-3">Who can deliver it?</h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={() => setSendToFriends(false)} className={modeBtn(!sendToFriends)}>
                  <FiGlobe className="text-xl text-brand shrink-0" />
                  <span><span className="block font-semibold">Anyone on campus</span><span className="text-xs text-gray-500">Fastest pickup</span></span>
                </button>
                <button type="button" onClick={() => setSendToFriends(true)} className={modeBtn(sendToFriends)}>
                  <FiUsers className="text-xl text-brand shrink-0" />
                  <span><span className="block font-semibold">Friends only</span><span className="text-xs text-gray-500">Only your friend list sees it</span></span>
                </button>
              </div>
            </section>

            <section>
              <label className="font-semibold mb-3 block" htmlFor="comments">Note for the shop <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                id="comments"
                onChange={(e) => setComments(e.target.value)}
                value={comments}
                rows={3}
                className="input resize-none"
                placeholder="Less spicy, extra chutney..."
                maxLength={100}
              />
              <p className="text-right text-xs text-gray-400 mt-1">{comments.length}/100</p>
            </section>
          </div>

          {/* Right: bill (sticky on laptop) */}
          <aside className="lg:col-span-2 lg:sticky lg:top-8 card p-5">
            <h2 className="font-bold text-lg mb-4">Bill summary</h2>
            <div className="space-y-2 text-gray-600">
              <div className="flex justify-between"><span>Items</span><span>{totalPrice} pts</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>Includes delivery partner fee</span><span>{Math.ceil((DELIVERY_RATE / 100) * totalPrice)} pts</span></div>
            </div>
            <div className="flex justify-between items-center border-t border-dashed border-gray-200 mt-4 pt-4">
              <span className="font-semibold">To pay</span>
              <span className="text-2xl font-bold">{payable} pts</span>
            </div>
            <p className={`text-sm mt-2 ${notEnough ? 'text-red-600' : 'text-gray-500'}`}>
              Wallet balance: {user?.coins ?? 0} pts{notEnough ? ' (not enough)' : ` → ${(user?.coins ?? 0) - payable} pts after ordering`}
            </p>

            {errorText && <div className="mt-4"><ErrorPop text={errorText} /></div>}

            <button
              disabled={totalPrice === 0 || placing || notEnough}
              onClick={orderCart}
              className="btn-primary w-full mt-5 text-lg"
            >
              {placing ? <Loading size="sm" light /> : `Place order · ${payable} pts`}
            </button>
            <p className="mt-4 text-xs text-center text-gray-400">
              Coins are taken when you order. If the order is cancelled, they come straight back.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
};

export default CartPage;
