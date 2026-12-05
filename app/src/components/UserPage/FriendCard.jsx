import React from 'react'
import { MdDone, MdClose, MdPersonRemoveAlt1 } from 'react-icons/md'

const FriendCard = ({ deleteTrue, accept, reject, name, sid, controls, pending, style }) => {
    const handleDelete = () => {
        if (window.confirm(deleteTrue ? `Remove ${name} from your friends?` : 'Decline this request?')) reject();
    };

    return (
        <div style={style} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 transition-colors animate-fade-in">
            <div className='flex items-center gap-3 min-w-0'>
                <span className="shrink-0 flex items-center justify-center bg-gradient-to-br from-sky-400 to-indigo-500 text-white h-11 w-11 rounded-full text-lg font-bold">
                    {name?.[0]}
                </span>
                <div className="min-w-0">
                    <p className="font-semibold truncate">{name}</p>
                    <p className="text-xs text-gray-500">SID {sid}{pending ? ' · waiting for reply' : ''}</p>
                </div>
            </div>
            {controls && (
                <div className='flex items-center gap-2 shrink-0'>
                    <button onClick={accept} title="Accept" className="h-9 px-3 bg-green-600 hover:bg-green-700 text-white text-sm font-medium flex items-center gap-1 rounded-full active:scale-90 transition">
                        <MdDone size={18} /> <span className="hidden sm:inline">Accept</span>
                    </button>
                    <button onClick={handleDelete} title="Decline" className="h-9 w-9 border border-gray-200 hover:bg-red-50 hover:text-red-600 text-gray-500 flex items-center justify-center rounded-full active:scale-90 transition">
                        <MdClose size={18} />
                    </button>
                </div>
            )}
            {deleteTrue && (
                <button onClick={handleDelete} title="Remove friend" className="shrink-0 h-9 w-9 text-gray-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center rounded-full active:scale-90 transition">
                    <MdPersonRemoveAlt1 size={18} />
                </button>
            )}
        </div>
    )
}

export default FriendCard
