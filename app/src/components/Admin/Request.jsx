import React, { useState } from 'react'
import { MdDone, MdOutlineMail } from 'react-icons/md'
import Loading from '../General/Loading'

const Request = ({ name, image, shopName, email, shopType, onClick, style }) => {
    const [busy, setBusy] = useState(false);
    const approve = async () => {
        setBusy(true);
        try { await onClick(); } finally { setBusy(false); }
    };

    return (
        <div style={style} className="card card-hover overflow-hidden animate-slide-up">
            <div className="relative h-36 bg-gray-100">
                {image && <img src={image} alt={shopName} className="w-full h-full object-cover" loading="lazy" />}
                {shopType && <span className="absolute top-3 left-3 text-xs font-semibold uppercase bg-white/90 px-2 py-1 rounded-md">{shopType}</span>}
            </div>
            <div className="p-4">
                <h3 className="text-lg font-bold">{shopName}</h3>
                <p className="text-sm text-gray-600 mt-1">Owner: {name}</p>
                <p className="text-sm text-gray-500 flex items-center gap-1 truncate"><MdOutlineMail /> {email}</p>
                <button onClick={approve} disabled={busy} className="btn w-full mt-4 bg-green-600 hover:bg-green-700 text-white">
                    {busy ? <Loading size="sm" light /> : <><MdDone size={20} /> Approve shop</>}
                </button>
            </div>
        </div>
    )
}

export default Request
