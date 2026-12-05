import React, { useEffect, useState } from 'react';
import { MdCheckCircle, MdError, MdInfo, MdClose } from 'react-icons/md';

// Tiny toast system. Call toast.success('Saved'), toast.error('...'), toast.info('...') from anywhere.
const listeners = new Set();
let nextId = 1;
const push = (type, message, ms = 3500) => {
    const item = { id: nextId++, type, message, ms };
    listeners.forEach((fn) => fn(item));
};
export const toast = {
    success: (m, ms) => push('success', m, ms),
    error: (m, ms) => push('error', m, ms),
    info: (m, ms) => push('info', m, ms),
};

const styles = {
    success: { icon: MdCheckCircle, cls: 'text-green-600' },
    error: { icon: MdError, cls: 'text-red-500' },
    info: { icon: MdInfo, cls: 'text-blue-500' },
};

export const Toaster = () => {
    const [items, setItems] = useState([]);

    useEffect(() => {
        const add = (item) => {
            setItems((prev) => [...prev.slice(-3), item]);
            setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== item.id)), item.ms);
        };
        listeners.add(add);
        return () => listeners.delete(add);
    }, []);

    return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-[100] flex flex-col gap-2 w-[92vw] max-w-sm pointer-events-none">
            {items.map(({ id, type, message }) => {
                const { icon: Icon, cls } = styles[type];
                return (
                    <div key={id} role="status" className="pointer-events-auto animate-toast-in flex items-start gap-3 bg-white rounded-xl shadow-lift border border-gray-100 px-4 py-3">
                        <Icon className={`text-xl shrink-0 mt-0.5 ${cls}`} />
                        <p className="text-sm text-gray-800 flex-1">{message}</p>
                        <button onClick={() => setItems((p) => p.filter((i) => i.id !== id))} className="text-gray-400 hover:text-gray-600" aria-label="Close">
                            <MdClose />
                        </button>
                    </div>
                );
            })}
        </div>
    );
};
