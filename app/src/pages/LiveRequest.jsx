import React, { useContext, useEffect, useState } from 'react';
import { SocketContext } from '../context/SocketContext';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UserDataContext } from '../context/UserContext';
import { MdOutlineDeliveryDining, MdOutlineLocationOn } from 'react-icons/md';
import { BiCoin } from 'react-icons/bi';
import Loading from '../components/General/Loading';
import { toast } from '../components/UI/toast';

const LiveRequest = () => {
    const { socket } = useContext(SocketContext);
    const navigate = useNavigate();
    const initial = useLocation().state?.request; // handed over by App.jsx when the event arrived
    const [receivesInfo, setReceivesInfo] = useState(Boolean(initial?.order));
    const [data, setData] = useState(initial?.order || {});
    const [shops, setShops] = useState(initial?.shops || []);
    const [delivery, setDelivery] = useState(initial?.deliveryFee ?? '');
    const [busy, setBusy] = useState(false);
    const { user } = useContext(UserDataContext);

    useEffect(() => {
        const handleOrderRequest = (info) => {
            setReceivesInfo(true);
            setData(info.order);
            setShops(info.shops);
            setDelivery(info.deliveryFee);
        };
        const handleOrderAccepted = () => {
            setShops([]);
            setDelivery('');
            setReceivesInfo(false);
            setData({});
            navigate('/order');
        };
        socket.on("order-request", handleOrderRequest);
        socket.on("order-accepted", handleOrderAccepted);
        return () => {
            socket.off("order-request", handleOrderRequest);
            socket.off("order-accepted", handleOrderAccepted);
        };
    }, [socket, navigate]);

    const acceptOrder = async () => {
        setBusy(true);
        try {
            await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order/confirm`, { userId: user?._id, orderId: data?._id });
            socket.emit("order-confirmed");
            toast.success('Delivery accepted. Check Orders → Deliveries.');
            navigate('/order');
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Could not accept this order. Someone may have taken it.');
        } finally {
            setBusy(false);
        }
    };

    // Opened directly (refresh or bookmark) with nothing pending: go back home
    useEffect(() => {
        if (!receivesInfo) navigate('/', { replace: true });
    }, [receivesInfo, navigate]);

    if (!receivesInfo) return null;

    return (
        <div className='min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-brand/10 via-white to-amber-50'>
            <div className='card w-full max-w-md p-6 text-center animate-slide-up'>
                <div className='relative mx-auto w-20 h-20 mb-4'>
                    <span className='absolute inset-0 rounded-full bg-brand/30 animate-ping' />
                    <span className='relative w-20 h-20 rounded-full bg-brand text-white flex items-center justify-center'>
                        <MdOutlineDeliveryDining size={40} />
                    </span>
                </div>
                <h1 className='text-2xl font-bold'>New delivery request</h1>
                <p className='text-gray-500 mt-1'>
                    {data?.userId?.name} <span className='text-gray-400'>({data?.userId?.sid})</span> needs food from <b className='text-gray-800'>{shops?.[0]?.shopName || 'a shop'}</b>
                </p>

                <div className='mt-5 inline-flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-full text-2xl font-bold'>
                    <BiCoin /> Earn {delivery} pts
                </div>

                <ul className='mt-5 text-left bg-gray-50 rounded-xl p-4 space-y-1 text-sm'>
                    {Array.isArray(data?.productDetails) && data.productDetails.map((p, i) => (
                        <li key={i}><b>{Math.round(p?.totalPrice / p?.item?.price)} ×</b> {p?.item?.productName}</li>
                    ))}
                </ul>

                {data?.userId?.address && (
                    <p className='mt-4 flex items-center justify-center gap-1 text-gray-700'>
                        <MdOutlineLocationOn className='text-brand' /> {data.userId.address}
                    </p>
                )}

                <div className='mt-6 grid grid-cols-2 gap-3'>
                    <button onClick={() => navigate('/')} className='btn-ghost'>Ignore</button>
                    <button onClick={acceptOrder} disabled={busy} className='btn bg-green-600 hover:bg-green-700 text-white'>
                        {busy ? <Loading size="sm" light /> : 'Accept'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LiveRequest;
