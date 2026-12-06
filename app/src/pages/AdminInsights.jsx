import React, { useEffect, useState } from "react";
import axios from 'axios';
import { MdStorefront, MdOutlineLocalPrintshop, MdFastfood, MdVerified } from "react-icons/md";
import { PiStudent } from "react-icons/pi";
import Request from "../components/Admin/Request";
import EmptyState from "../components/UI/EmptyState";
import { CardSkeleton, Skeleton } from "../components/UI/Skeleton";
import useLiveRefresh from "../hooks/useLiveRefresh";
import { toast } from "../components/UI/toast";

const AdminInsights = () => {
    const [requests, setRequests] = useState([]);
    const [shops, setShops] = useState([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [loading, setLoading] = useState(true);

    const load = async () => {
        const [s, u, r] = await Promise.allSettled([
            axios.get(`${import.meta.env.VITE_SHOP_BASE_URL}/get-shops`),
            axios.get(`${import.meta.env.VITE_USER_BASE_URL}/all`),
            axios.get(`${import.meta.env.VITE_SHOP_BASE_URL}/get-unverified`),
        ]);
        if (s.status === 'fulfilled') setShops(s.value.data.shops || []);
        if (u.status === 'fulfilled') setTotalUsers(u.value.data.students?.length || 0);
        if (r.status === 'fulfilled') setRequests(r.value.data.shops || []);
        setLoading(false);
    };

    // Load once (this used to re-fetch in an endless loop)
    useEffect(() => { load(); }, []);
    useLiveRefresh(load);

    const verifyShop = async (shop) => {
        try {
            await axios.post(`${import.meta.env.VITE_USER_BASE_URL}/verify-shop`, { shopId: shop._id });
            toast.success(`${shop.shopName} is now live`);
            setRequests((prev) => prev.filter((x) => x._id !== shop._id));
            setShops((prev) => [...prev, { ...shop, verified: true }]);
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Could not approve the shop');
        }
    };

    const stats = [
        { label: 'Students', value: totalUsers, icon: PiStudent, cls: 'from-sky-500 to-indigo-500' },
        { label: 'Live shops', value: shops.length, icon: MdStorefront, cls: 'from-brand to-orange-400' },
        { label: 'Food shops', value: shops.filter((s) => s.shopType === 'food').length, icon: MdFastfood, cls: 'from-emerald-500 to-teal-500' },
        { label: 'Print shops', value: shops.filter((s) => s.shopType === 'print').length, icon: MdOutlineLocalPrintshop, cls: 'from-violet-500 to-fuchsia-500' },
    ];

    return (
        <div className="page">
            <h1 className="page-title">Admin dashboard</h1>
            <p className="text-gray-500 mb-6">Overview of everyone on UniMart.</p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map(({ label, value, icon: Icon, cls }, i) => (
                    <div key={label} style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                        className={`relative overflow-hidden rounded-2xl p-5 text-white bg-gradient-to-br ${cls} shadow-card animate-slide-up`}>
                        <Icon className="absolute -right-2 -bottom-2 text-7xl opacity-20" />
                        <p className="text-sm text-white/80">{label}</p>
                        {loading ? <Skeleton className="h-9 w-12 mt-1 bg-white/30" /> : <p className="text-4xl font-bold tabular-nums">{value}</p>}
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-bold">Shops waiting for approval</h2>
                {!loading && requests.length > 0 && <span className="bg-brand text-white text-xs font-semibold px-2 py-0.5 rounded-full">{requests.length}</span>}
            </div>

            {loading ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
            ) : requests.length === 0 ? (
                <div className="card"><EmptyState icon={MdVerified} title="All caught up" text="New shop registrations will appear here for approval." /></div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {requests.map((req, i) => (
                        <Request key={req._id} style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                            onClick={() => verifyShop(req)} name={req?.owner?.name} image={req?.shopImage} email={req?.owner?.email}
                            shopName={req?.shopName} shopType={req?.shopType} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminInsights;
