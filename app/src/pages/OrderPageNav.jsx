import React, { useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { MdCall, MdDone, MdOutlineLocalPrintshop, MdOutlineDeliveryDining } from 'react-icons/md';
import { IoBagCheckOutline } from 'react-icons/io5';
import { FiClock } from 'react-icons/fi';
import ErrorPop from '../components/General/ErrorPop';
import Loading from '../components/General/Loading';
import EmptyState from '../components/UI/EmptyState';
import { ListSkeleton } from '../components/UI/Skeleton';
import { toast } from '../components/UI/toast';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { UserDataContext } from '../context/UserContext';

const ACTIVE = ['Pending', 'Accepted', 'Completed', 'Out for Delivery'];
const FOOD_STEPS = ['Accepted', 'Completed', 'Out for Delivery', 'Delivered'];
const STEP_LABEL = { Pending: 'Waiting', Accepted: 'Preparing', Completed: 'Ready', 'Out for Delivery': 'On the way', Delivered: 'Delivered' };

const STATUS_STYLE = {
    Pending: 'bg-amber-50 text-amber-700',
    Accepted: 'bg-blue-50 text-blue-700',
    Completed: 'bg-indigo-50 text-indigo-700',
    'Out for Delivery': 'bg-orange-50 text-orange-700',
    Delivered: 'bg-green-50 text-green-700',
    Cancelled: 'bg-red-50 text-red-700',
};

const sortOrders = (orders = []) => [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
const when = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const qty = (p) => Math.round((p?.totalPrice || 0) / (p?.item?.price || 1));
const shortId = (id = '') => `#${id.slice(-6).toUpperCase()}`;

const StatusPill = ({ status, label }) => (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS_STYLE[status] || 'bg-gray-100 text-gray-700'}`}>
        {label || status}
    </span>
);

// Little step tracker for food orders
const Progress = ({ status }) => {
    const at = FOOD_STEPS.indexOf(status);
    return (
        <div className="flex items-center gap-1 mt-4">
            {FOOD_STEPS.map((s, i) => (
                <div key={s} className="flex-1">
                    <div className={`h-1.5 rounded-full transition-colors duration-500 ${i <= at ? 'bg-brand' : 'bg-gray-200'}`} />
                    <p className={`text-[11px] mt-1 ${i <= at ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{STEP_LABEL[s]}</p>
                </div>
            ))}
        </div>
    );
};

// Person row with a real "call" link (works on phones, opens the dialer app on laptops)
const Contact = ({ person, subtitle }) => (
    <div className="flex items-center justify-between gap-3 mt-4 p-3 rounded-xl bg-gray-50">
        <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-brand to-orange-400 text-white font-bold flex items-center justify-center">
                {person?.name?.[0] || '?'}
            </span>
            <div className="min-w-0">
                <p className="font-semibold truncate">{person?.name || 'Not assigned yet'}</p>
                {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
            </div>
        </div>
        {person?.phone && (
            <a href={`tel:${person.phone}`} title={`Call ${person.phone}`} className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-green-600 text-white text-sm font-medium hover:bg-green-700 active:scale-95 transition">
                <MdCall size={16} /> <span className="hidden sm:inline">{person.phone}</span><span className="sm:hidden">Call</span>
            </a>
        )}
    </div>
);

const Items = ({ items }) => (
    <ul className="mt-3 space-y-1 text-sm">
        {items?.map((p, i) => (
            <li key={p?.item?._id || i} className="flex justify-between gap-3">
                <span><span className="font-semibold">{qty(p)} ×</span> {p?.item?.productName}</span>
                <span className="text-gray-500 tabular-nums">₹{p?.totalPrice}</span>
            </li>
        ))}
    </ul>
);

const Card = ({ children, style }) => (
    <section style={style} className="card p-5 animate-slide-up">{children}</section>
);

const CardHead = ({ title, sub, status, statusLabel, icon: Icon }) => (
    <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 w-10 h-10 rounded-xl bg-brand-light text-brand flex items-center justify-center">
                <Icon className="text-xl" />
            </span>
            <div className="min-w-0">
                <h3 className="font-bold truncate">{title}</h3>
                <p className="text-xs text-gray-500">{sub}</p>
            </div>
        </div>
        <StatusPill status={status} label={statusLabel} />
    </div>
);

// 4-digit OTP entry for the delivery person
const OtpEntry = ({ orderId, onDone }) => {
    const [digits, setDigits] = useState(['', '', '', '']);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const refs = useRef([]);
    const { user } = useContext(UserDataContext);

    const set = (i, v) => {
        const d = v.replace(/\D/g, '').slice(-1);
        setDigits((prev) => prev.map((x, j) => (j === i ? d : x)));
        if (d && i < 3) refs.current[i + 1]?.focus();
    };

    const submit = async () => {
        setBusy(true);
        setError('');
        try {
            await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order/markDelivered`, {
                orderId, deliveryPersonId: user?._id, otp: digits.join(''),
            });
            toast.success('Delivered! Coins added to your wallet.');
            onDone();
        } catch (e) {
            setError(e?.response?.data?.message || 'Wrong OTP');
            setDigits(['', '', '', '']);
            refs.current[0]?.focus();
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mt-4 p-4 rounded-xl border border-dashed border-gray-300 text-center">
            <p className="text-sm text-gray-600 mb-3">Ask the customer for their 4-digit OTP</p>
            <div className="flex justify-center gap-2 mb-3">
                {digits.map((d, i) => (
                    <input
                        key={i}
                        ref={(el) => (refs.current[i] = el)}
                        value={d}
                        inputMode="numeric"
                        aria-label={`OTP digit ${i + 1}`}
                        onChange={(e) => set(i, e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus();
                            if (e.key === 'Enter' && digits.every(Boolean)) submit();
                        }}
                        className={`w-12 h-12 text-center text-xl font-semibold rounded-xl border-2 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10 ${d ? 'border-brand/60 animate-pop' : 'border-gray-200'}`}
                    />
                ))}
            </div>
            {error && <div className="mb-3"><ErrorPop text={error} /></div>}
            <button disabled={!digits.every(Boolean) || busy} onClick={submit} className="btn-primary w-full">
                {busy ? <Loading size="sm" light /> : 'Confirm delivery'}
            </button>
        </div>
    );
};

const OrderPageNav = () => {
    const { user } = useContext(UserDataContext);
    const isStudent = user?.role === 'Student';
    const [placedOrders, setPlacedOrders] = useState([]);
    const [deliveryOrders, setDeliveryOrders] = useState([]);
    const [shopPastOrders, setShopPastOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [activeTab, setActiveTab] = useState(isStudent ? 'placed' : 'past');

    const load = async () => {
        const base = import.meta.env.VITE_CART_BASE_URL;
        const jobs = [
            axios.get(`${base}/order/${user?._id}`).then((r) => setPlacedOrders(sortOrders(r.data.order))).catch(() => { }),
            axios.get(`${base}/order/history/${user?._id}`).then((r) => setShopPastOrders(sortOrders(r.data.orders))).catch(() => { }),
        ];
        if (isStudent) jobs.push(axios.get(`${base}/order/delivery/${user?._id}`).then((r) => setDeliveryOrders(sortOrders(r.data.orders))).catch(() => setDeliveryOrders([])));
        await Promise.all(jobs);
        setLoading(false);
    };

    useEffect(() => { if (user?._id) load(); }, [user?._id]);
    useLiveRefresh(() => { if (user?._id) load(); });

    const act = async (id, url, body, okMsg) => {
        setBusyId(id);
        try {
            await axios.post(url, body);
            toast.success(okMsg);
            await load();
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Something went wrong');
        } finally {
            setBusyId(null);
        }
    };

    const activePlaced = placedOrders.filter((o) =>
        o?.pdfLink ? o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Delivered' : ACTIVE.includes(o.orderStatus));
    const pastPlaced = placedOrders.filter((o) => !ACTIVE.includes(o.orderStatus));
    // A student's history has both the orders they placed and the ones they delivered
    const past = isStudent
        ? sortOrders([...pastPlaced, ...shopPastOrders.map((o) => ({ ...o, deliveredByMe: true }))])
        : shopPastOrders;

    const tabs = isStudent
        ? [['placed', 'My orders', activePlaced.length], ['delivery', 'Deliveries', deliveryOrders.length], ['past', 'History', past.length]]
        : [['past', 'Order history', past.length]];

    const stagger = (i) => ({ animationDelay: `${i * 50}ms`, animationFillMode: 'both' });

    const renderPlaced = (o, i) => o?.pdfLink ? (
        <Card key={o._id} style={stagger(i)}>
            <CardHead icon={MdOutlineLocalPrintshop} title={o?.shopId?.shopName || 'Print shop'} sub={`Print ${shortId(o._id)} · ${when(o.createdAt)}`} status={o.orderStatus}
                statusLabel={o.orderStatus === 'Completed' ? 'Ready to collect' : o.orderStatus} />
            <p className="text-sm text-gray-600 mt-3">{o.orderStatus === 'Completed' ? 'Your prints are ready. Collect them from the shop.' : 'The shop is printing your file.'}</p>
            {o.comments && <p className="text-sm mt-2"><span className="text-gray-500">Note:</span> {o.comments}</p>}
            <Contact person={o?.shopId?.owner} subtitle="Shop owner" />
            {o.orderStatus === 'Completed' && (
                <button disabled={busyId === o._id} onClick={() => act(o._id, `${import.meta.env.VITE_SHOP_BASE_URL}/mark-as-picked`, { orderId: o._id, userId: user?._id }, 'Marked as picked up')}
                    className="btn w-full mt-4 bg-green-600 hover:bg-green-700 text-white">
                    {busyId === o._id ? <Loading size="sm" light /> : <><MdDone size={20} /> I have picked it up</>}
                </button>
            )}
        </Card>
    ) : (
        <Card key={o._id} style={stagger(i)}>
            <CardHead icon={IoBagCheckOutline} title={o?.shopId?.shopName || 'Food order'} sub={`${shortId(o._id)} · ${when(o.createdAt)}`} status={o.orderStatus} statusLabel={STEP_LABEL[o.orderStatus]} />
            <Progress status={o.orderStatus} />
            <Items items={o.productDetails} />
            {o.comments && <p className="text-sm mt-2"><span className="text-gray-500">Note:</span> {o.comments}</p>}
            <Contact person={o?.deliveryPersonId} subtitle={o?.deliveryPersonId?.sid ? `Delivering · SID ${o.deliveryPersonId.sid}` : 'Delivery person'} />
            {o.orderStatus === 'Pending' && (
                <div className="mt-4">
                    <p className="text-sm text-gray-500 flex items-center gap-2 mb-3"><FiClock /> Waiting for a delivery partner near the shop to accept.</p>
                    {o.chargedAtOrder && <p className="text-sm text-gray-600 mb-3">{o.orderTotal} pts were taken from your wallet. They come back if you cancel.</p>}
                    <button disabled={busyId === o._id}
                        onClick={() => window.confirm('Cancel this order and get your coins back?') && act(o._id, `${import.meta.env.VITE_CART_BASE_URL}/order/cancel-mine`, { orderId: o._id }, 'Order cancelled. Coins refunded.')}
                        className="btn w-full border border-red-200 text-red-600 hover:bg-red-50">
                        {busyId === o._id ? <Loading size="sm" /> : 'Cancel order'}
                    </button>
                </div>
            )}
            {o.orderStatus === 'Out for Delivery' && o.otp && (
                <div className="mt-4 p-4 rounded-xl bg-brand text-white text-center">
                    <p className="text-sm text-white/80">Share this OTP with {o?.deliveryPersonId?.name?.split(' ')[0]} when the food arrives</p>
                    <p className="text-3xl font-bold tracking-[0.4em] mt-1">{o.otp}</p>
                </div>
            )}
        </Card>
    );

    const renderDelivery = (o, i) => (
        <Card key={o._id} style={stagger(i)}>
            <CardHead icon={MdOutlineDeliveryDining} title={`For ${o?.userId?.name?.split(' ')[0] || 'a student'}`} sub={`from ${o?.shopId?.shopName} · ${shortId(o._id)}`}
                status={o.orderStatus} statusLabel={STEP_LABEL[o.orderStatus]} />
            <Progress status={o.orderStatus} />
            <Items items={o.productDetails} />
            {o?.userId?.address && <p className="text-sm mt-3"><span className="text-gray-500">Drop at:</span> {o.userId.address}</p>}
            <Contact person={o?.userId} subtitle={o?.userId?.sid ? `Customer · SID ${o.userId.sid}` : 'Customer'} />
            <p className="mt-3 text-sm font-medium text-green-700">You earn {Math.ceil(0.08 * (o.productDetails || []).reduce((n, p) => n + (p.totalPrice || 0), 0))} pts when the customer gives you the OTP.</p>
            {(o.orderStatus === 'Accepted' || o.orderStatus === 'Completed') && (
                <>
                    <p className="mt-4 text-sm text-gray-500 flex items-center gap-2">
                        <FiClock /> {o.orderStatus === 'Completed' ? 'The shop says it is ready. Go and collect it.' : 'The shop is preparing it. Press the button once you have the food in your hand.'}
                    </p>
                    <button disabled={busyId === o._id} onClick={() => act(o._id, `${import.meta.env.VITE_CART_BASE_URL}/order/markForDelivery`, { orderId: o._id, deliveryPersonId: user?._id }, 'Picked up. Head to the customer!')}
                        className="btn w-full mt-3 bg-green-600 hover:bg-green-700 text-white">
                        {busyId === o._id ? <Loading size="sm" light /> : <><MdDone size={20} /> I have picked it up</>}
                    </button>
                </>
            )}
            {o.orderStatus === 'Out for Delivery' && <OtpEntry orderId={o._id} onDone={load} />}
        </Card>
    );

    const renderPast = (o, i) => (
        <Card key={(o.deliveredByMe ? 'd' : 'p') + o._id} style={stagger(i)}>
            <CardHead icon={o?.pdfLink ? MdOutlineLocalPrintshop : IoBagCheckOutline} title={o?.shopId?.shopName || (o?.pdfLink ? 'Print order' : 'Food order')}
                sub={`${o.deliveredByMe ? 'You delivered · ' : ''}${shortId(o._id)} · ${when(o.updatedAt)}`} status={o.orderStatus} />
            {!isStudent && o?.userId?.name && <p className="text-sm text-gray-500 mt-2">Customer: {o.userId.name}{o?.deliveryPersonId?.name ? ` · Delivered by ${o.deliveryPersonId.name}` : ''}</p>}
            {o.deliveredByMe && o.orderStatus === 'Delivered' && <p className="text-sm text-emerald-600 font-medium mt-2">You earned {Math.ceil((o.orderTotal || 0) * 0.08)} pts</p>}
            {o?.pdfLink
                ? <a href={o.pdfLink} target="_blank" rel="noreferrer" className="block mt-3 text-sm text-blue-600 hover:underline break-all">{o.pdfLink}</a>
                : <Items items={o.productDetails} />}
        </Card>
    );

    const list = activeTab === 'placed' ? activePlaced : activeTab === 'delivery' ? deliveryOrders : past;
    const render = activeTab === 'placed' ? renderPlaced : activeTab === 'delivery' ? renderDelivery : renderPast;
    const empty = {
        placed: ['No active orders', 'Orders you place show up here with live status.'],
        delivery: ['No deliveries right now', "Turn on 'Earn coins' in your profile to get live delivery requests."],
        past: ['No past orders yet', 'Finished and cancelled orders will be listed here.'],
    }[activeTab];

    return (
        <div className="page">
            <h1 className="page-title mb-5">Orders</h1>

            <div className="sticky top-0 lg:top-4 z-20 mb-6 bg-gray-50/90 backdrop-blur py-2 -mx-1 px-1">
                <div className="inline-flex p-1 rounded-2xl bg-gray-200/70 w-full sm:w-auto">
                    {tabs.map(([key, label, count]) => (
                        <button key={key} onClick={() => setActiveTab(key)}
                            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-semibold transition-all
                                ${activeTab === key ? 'bg-white text-gray-900 shadow-card' : 'text-gray-500 hover:text-gray-800'}`}>
                            {label}
                            {!loading && count > 0 && <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${activeTab === key ? 'bg-brand text-white' : 'bg-gray-300 text-gray-700'}`}>{count}</span>}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <ListSkeleton rows={3} />
            ) : list.length === 0 ? (
                <EmptyState icon={IoBagCheckOutline} title={empty[0]} text={empty[1]} />
            ) : (
                <div key={activeTab} className="grid gap-5 lg:grid-cols-2 items-start">
                    {list.map(render)}
                </div>
            )}
        </div>
    );
};

export default OrderPageNav;
