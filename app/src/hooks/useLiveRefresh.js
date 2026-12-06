import { useEffect, useRef } from 'react';

export const REFRESH_EVENT = 'unimart:refresh';

// Ask every mounted page to reload its data (called by App when a live event or the fallback timer fires)
export const requestRefresh = () => window.dispatchEvent(new Event(REFRESH_EVENT));

// Run `fn` whenever something changed live (order status, wallet, ...) so nobody has to refresh
export default function useLiveRefresh(fn) {
    const ref = useRef(fn);
    ref.current = fn;
    useEffect(() => {
        const handler = () => ref.current?.();
        window.addEventListener(REFRESH_EVENT, handler);
        return () => window.removeEventListener(REFRESH_EVENT, handler);
    }, []);
}
