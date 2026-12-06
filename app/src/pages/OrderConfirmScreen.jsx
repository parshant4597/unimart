import React, { useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import loadingorder from '../assets/loadingorder.gif';
import acceptedorder from '../assets/acceptedorder.gif';
import { useLocation, useNavigate } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { UserDataContext } from '../context/UserContext';

const WAIT_SECONDS = 35; // how long to wait for a delivery person before moving on

const OrderConfirmScreen = () => {
    const [left, setLeft] = useState(WAIT_SECONDS);
    const [accepted, setAccepted] = useState(false);
    const navigate = useNavigate();
    const { notified, orderId } = useLocation().state || {}; // how many partners were pinged, and which order
    const { socket } = useContext(SocketContext);
    const { user } = useContext(UserDataContext);
    const done = useRef(false);

    // Move on as soon as the order is taken. The live event can be missed (reconnect, tab asleep),
    // so the order is also checked every 3 seconds.
    useEffect(() => {
        const onAccepted = () => {
            if (done.current) return;
            done.current = true;
            setAccepted(true);
            setTimeout(() => navigate('/order'), 2500);
        };
        const check = async () => {
            if (done.current || !user?._id) return;
            try {
                const { data } = await axios.get(`${import.meta.env.VITE_CART_BASE_URL}/order/${user._id}`);
                const list = data?.order || [];
                const mine = orderId ? list.find((o) => o._id === orderId) : null;
                if (mine && mine.orderStatus !== 'Pending') {
                    if (mine.orderStatus === 'Cancelled') { done.current = true; navigate('/order'); }
                    else onAccepted();
                }
            } catch { /* try again on the next tick */ }
        };
        const onUpdated = (info) => { if (!orderId || info?.orderId === orderId) check(); };
        socket.on("order-accepted", onAccepted);
        socket.on("order-updated", onUpdated);
        check();
        const timer = setInterval(check, 3000);
        return () => {
            socket.off("order-accepted", onAccepted);
            socket.off("order-updated", onUpdated);
            clearInterval(timer);
        };
    }, [navigate, socket, orderId, user?._id]);

    useEffect(() => {
        if (accepted) return;
        if (left <= 0) { navigate('/order'); return; }
        const id = setTimeout(() => setLeft((s) => s - 1), 1000);
        return () => clearTimeout(id);
    }, [left, accepted, navigate]);

    const pct = ((WAIT_SECONDS - left) / WAIT_SECONDS) * 100;

    if (accepted) {
        return (
            <div className='min-h-screen flex flex-col items-center justify-center px-6 bg-white animate-fade-in'>
                <img src={acceptedorder} alt="" className='w-64' />
                <h1 className='text-2xl font-bold mt-4'>Order confirmed! 🎉</h1>
                <p className='text-gray-500 mt-1'>A delivery partner is on it. Taking you to your orders…</p>
            </div>
        );
    }

    return (
        <div className='min-h-screen flex flex-col items-center justify-center px-6 bg-[#FFDF1D]'>
            <div className='w-full max-w-md text-center'>
                <img src={loadingorder} alt="" className='mx-auto w-64' />
                <h1 className='text-2xl font-bold mt-2'>Finding someone to deliver…</h1>
                <p className='text-gray-800/80 mt-1'>We have pinged students who are delivering right now.</p>

                <div className='mt-8 h-2 w-full rounded-full bg-black/10 overflow-hidden'>
                    <div className='h-full bg-black/70 transition-all duration-1000 ease-linear' style={{ width: `${pct}%` }} />
                </div>
                <p className='text-sm mt-2 text-gray-800/70'>
                    {left > WAIT_SECONDS - 15 ? 'Usually takes a few seconds' : `No one yet. Checking for ${left}s more…`}
                </p>

                <button onClick={() => navigate('/order')} className='mt-8 btn bg-black/80 hover:bg-black text-white'>
                    Go to my orders
                </button>
            </div>
        </div>
    );
};

export default OrderConfirmScreen;
