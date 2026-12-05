import React, { useContext, useEffect, useState } from 'react'
import Item from '../components/Restaurant/Item'
import { BiPlus, BiFoodMenu } from 'react-icons/bi'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { UserDataContext } from '../context/UserContext'
import { Skeleton } from '../components/UI/Skeleton'
import EmptyState from '../components/UI/EmptyState'
import { toast } from '../components/UI/toast'

const MenuShop = () => {
    const navigate = useNavigate();
    const [menu, setMenu] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useContext(UserDataContext);

    useEffect(() => {
        axios.get(`${import.meta.env.VITE_PRODUCT_BASE_URL}/menu/${user?._id}`)
            .then((res) => setMenu(res.data.products || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [user?._id]);

    const addBtn = (
        <button onClick={() => navigate('/editmenu/add')} className='btn-primary !py-2.5'>
            <BiPlus size={20} /> Add item
        </button>
    );

    return (
        <div className='page'>
            <header className="flex flex-wrap justify-between items-center gap-3 mb-6">
                <div>
                    <h1 className="page-title">Your menu</h1>
                    <p className="text-sm text-gray-500">{loading ? 'Loading…' : `${menu.length} item${menu.length === 1 ? '' : 's'} · ${menu.filter((m) => m.isVeg).length} veg`}</p>
                </div>
                {addBtn}
            </header>

            {loading ? (
                <div className="grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
            ) : menu.length === 0 ? (
                <div className="card"><EmptyState icon={BiFoodMenu} title="Your menu is empty" text="Add your first dish so students can order it." action={addBtn} /></div>
            ) : (
                <div className='grid gap-4 lg:grid-cols-2'>
                    {menu.map((prod, i) => (
                        <Item key={prod?._id} itemId={prod?._id}
                            onDeleted={(id) => { setMenu((m) => m.filter((p) => p._id !== id)); toast.success('Item removed'); }}
                            itemName={prod?.productName} itemImage={prod?.productImg} itemDesc={prod?.desc} itemPrice={prod?.price} isVeg={prod?.isVeg}
                            style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }} />
                    ))}
                </div>
            )}
        </div>
    )
}

export default MenuShop
