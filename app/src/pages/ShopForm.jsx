import React, { useState, useContext } from 'react';
import InputVal from '../components/General/InputVal';
import Loading from '../components/General/Loading';
import { useNavigate } from 'react-router-dom';
import ErrorPop from '../components/General/ErrorPop';
import AuthLayout from '../components/General/AuthLayout';
import axios from 'axios';
import { MdStorefront, MdFastfood, MdOutlineLocalPrintshop } from 'react-icons/md';
import { FiImage, FiMapPin } from 'react-icons/fi';
import { UserDataContext } from '../context/UserContext'
import getPosition from '../utils/getPosition';
import { toast } from '../components/UI/toast';

const ShopForm = () => {
    const [shopName, setShopName] = useState('');
    const [shopImage, setShopImage] = useState('');
    const [imgOk, setImgOk] = useState(true);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [shopType, setShopType] = useState("food");
    const [pos, setPos] = useState(null);
    const navigate = useNavigate();
    const { user, setUser } = useContext(UserDataContext);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!shopName.trim() || !shopImage.trim()) return setError('Add a shop name and an image link.');
        setLoading(true);
        setError('');
        try {
            const res = await axios.post(`${import.meta.env.VITE_SHOP_BASE_URL}/create-shop`,
                { shopName: shopName.trim(), shopType, shopImage: shopImage.trim(), owner: user._id, ...(pos || {}) });
            setUser(res.data.user);
            toast.success('Shop submitted! An admin will approve it soon.');
            navigate('/');
        } catch (err) {
            setError(err?.response?.data?.message || 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    const typeBtn = (val, label, Icon) => (
        <button type="button" onClick={() => setShopType(val)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl border-2 font-medium transition-colors
                ${shopType === val ? 'border-brand bg-brand-light/60 text-brand' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
            <Icon size={26} /> {label}
        </button>
    );

    return (
        <AuthLayout title="Set up your shop" subtitle="Just a few details and you are ready to sell on campus.">
            <form onSubmit={handleSubmit}>
                <p className="text-sm font-medium text-gray-700 mb-1.5">What do you sell?</p>
                <div className="flex gap-3 mb-4">
                    {typeBtn('food', 'Food', MdFastfood)}
                    {typeBtn('print', 'Printing', MdOutlineLocalPrintshop)}
                </div>
                <InputVal value={shopName} onChange={(e) => setShopName(e.target.value)} fieldVal="Shop name" type="text" placeholder="Shown to students" icon={MdStorefront} />
                <InputVal value={shopImage} onChange={(e) => { setImgOk(true); setShopImage(e.target.value); }} fieldVal="Cover image link" type="url" placeholder="https://…" icon={FiImage} />
                {shopImage && (
                    <div className="h-36 rounded-xl overflow-hidden bg-gray-100 mb-4 flex items-center justify-center">
                        {imgOk
                            ? <img src={shopImage} onError={() => setImgOk(false)} alt="Preview" className="w-full h-full object-cover animate-fade-in" />
                            : <p className="text-sm text-red-600">That link does not load an image.</p>}
                    </div>
                )}
                <button type="button" onClick={async () => { try { setPos(await getPosition()); toast.success('Location captured'); } catch (e) { setError(e.message); } }}
                    className={`w-full mb-4 flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed font-medium transition-colors ${pos ? 'border-green-500 text-green-700 bg-green-50' : 'border-gray-300 text-gray-600 hover:border-brand'}`}>
                    <FiMapPin /> {pos ? 'Shop location captured' : 'Use my current location as the shop location'}
                </button>
                {error && <div className="mb-4"><ErrorPop text={error} /></div>}
                <button type="submit" disabled={loading} className="btn-primary w-full text-lg">
                    {loading ? <Loading size="sm" light /> : 'Submit for approval'}
                </button>
            </form>
        </AuthLayout>
    );
};

export default ShopForm;
