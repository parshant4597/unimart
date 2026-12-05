import axios from 'axios';
import React from 'react'
import { MdDeleteOutline } from 'react-icons/md';
import { FiMinus, FiPlus } from 'react-icons/fi';

const FALLBACK = "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Good_Food_Display_-_NCI_Visuals_Online.jpg/320px-Good_Food_Display_-_NCI_Visuals_Online.jpg";

// Veg / non-veg mark drawn in CSS (no external image needed)
const DietMark = ({ isVeg }) => (
    <span title={isVeg ? 'Veg' : 'Non-veg'} className={`inline-flex items-center justify-center w-4 h-4 border-2 rounded-sm ${isVeg ? 'border-green-600' : 'border-red-700'}`}>
        <span className={`w-2 h-2 rounded-full ${isVeg ? 'bg-green-600' : 'bg-red-700'}`} />
    </span>
);

// One menu item. `options` = customer view with +/- buttons; otherwise shopkeeper view with delete.
// cartQty is controlled by the parent so it always matches the server cart.
const Item = ({ itemId, onDeleted, onAddToCart, onRemoveFromCart, cartQty = 0, busy, itemPrice, itemName, itemImage, isVeg, itemDesc, options, style }) => {
    const deleteProduct = async () => {
        try {
            if (!window.confirm("Are you sure you want to remove this product from the menu?")) return;
            await axios.get(`${import.meta.env.VITE_PRODUCT_BASE_URL}/delete/${itemId}`);
            onDeleted?.(itemId);
        } catch (error) {
            console.log(error);
        }
    }

    return (
        <div style={style} className="card card-hover group flex items-stretch gap-4 p-3 animate-slide-up">
            <div className="flex-1 min-w-0 flex flex-col py-1">
                <DietMark isVeg={isVeg} />
                <h2 className="text-lg font-semibold mt-1.5 leading-snug">{itemName}</h2>
                <p className="text-sm font-bold text-gray-900 mt-0.5">₹{itemPrice}</p>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{itemDesc}</p>
            </div>

            <div className="relative w-28 sm:w-32 shrink-0 flex flex-col items-center">
                <div className="w-full h-24 sm:h-28 rounded-xl overflow-hidden bg-gray-100">
                    <img
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        src={itemImage || FALLBACK}
                        onError={(e) => { e.currentTarget.src = FALLBACK; }}
                        alt={itemName}
                        loading="lazy"
                    />
                </div>

                {!options && (
                    <button onClick={deleteProduct} className="mt-2 inline-flex items-center gap-1 text-sm text-red-600 hover:bg-red-50 px-3 py-1 rounded-full transition-colors">
                        <MdDeleteOutline size={18} /> Remove
                    </button>
                )}

                {options && (
                    <div className="-mt-4 z-10">
                        {cartQty === 0 ? (
                            <button
                                disabled={busy}
                                onClick={onAddToCart}
                                className="bg-white text-brand font-bold border border-gray-200 shadow-card px-6 py-1.5 rounded-lg hover:bg-brand hover:text-white transition-colors active:scale-95 disabled:opacity-60"
                            >
                                ADD
                            </button>
                        ) : (
                            <div className="flex items-center bg-brand text-white rounded-lg shadow-card animate-pop">
                                <button disabled={busy} aria-label="Remove one" onClick={onRemoveFromCart} className="px-2.5 py-2 hover:bg-black/10 rounded-l-lg disabled:opacity-60">
                                    <FiMinus />
                                </button>
                                <span className="w-7 text-center font-bold tabular-nums">{cartQty}</span>
                                <button disabled={busy} aria-label="Add one" onClick={onAddToCart} className="px-2.5 py-2 hover:bg-black/10 rounded-r-lg disabled:opacity-60">
                                    <FiPlus />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Item
