import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FiMapPin } from 'react-icons/fi';
import getPosition from '../../utils/getPosition';
import Loading from './Loading';
import { toast } from '../UI/toast';

// Shopkeepers pin the shop to where they are standing. Only delivery partners within 250 m get requests.
const ShopLocationCard = () => {
    const [saved, setSaved] = useState(undefined); // undefined = loading, null = not set
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        axios.get(`${import.meta.env.VITE_SHOP_BASE_URL}/location`)
            .then((r) => setSaved(r.data.location))
            .catch(() => setSaved(null));
    }, []);

    const pin = async () => {
        setBusy(true);
        try {
            const pos = await getPosition();
            const { data } = await axios.post(`${import.meta.env.VITE_SHOP_BASE_URL}/location`, pos);
            setSaved(data.location);
            toast.success('Shop location saved');
        } catch (e) {
            toast.error(e?.response?.data?.message || e.message);
        } finally {
            setBusy(false);
        }
    };

    const unpin = async () => {
        setBusy(true);
        try {
            await axios.delete(`${import.meta.env.VITE_SHOP_BASE_URL}/location`);
            setSaved(null);
            toast.success('Pin removed. Every delivery partner on campus will get your orders.');
        } catch (e) {
            toast.error(e?.response?.data?.message || e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={`mt-4 p-3 rounded-xl border-2 ${saved ? 'border-green-500 bg-green-50' : 'border-amber-300 bg-amber-50'}`}>
            <div className="flex items-start gap-3">
                <FiMapPin className={`mt-1 shrink-0 ${saved ? 'text-green-600' : 'text-amber-600'}`} />
                <div className="flex-1 min-w-0">
                    <p className="font-semibold">{saved ? 'Shop location is set' : 'Set your shop location'}</p>
                    <p className="text-xs text-gray-600">
                        {saved
                            ? 'Only delivery partners within 250 m get your orders. Stand at the shop and press again to move it.'
                            : 'Stand at your shop and press the button. Until then, every delivery partner on campus is notified.'}
                    </p>
                </div>
            </div>
            <button onClick={pin} disabled={busy} className="btn w-full mt-3 bg-white border border-gray-200 hover:bg-gray-50 !py-2 text-sm">
                {busy ? <Loading size="sm" /> : <><FiMapPin /> {saved ? 'Update to my current location' : 'Pin shop here'}</>}
            </button>
            {saved && (
                <button onClick={unpin} disabled={busy} className="w-full mt-2 text-xs text-gray-500 hover:text-red-600 underline">
                    Remove pin (notify all delivery partners)
                </button>
            )}
        </div>
    );
};

export default ShopLocationCard;
