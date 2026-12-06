import { useEffect } from 'react';
import axios from 'axios';

const REFRESH_MS = 60 * 1000;

// While a student has "Earn coins" on, keep their position fresh on the server so
// delivery requests from shops within 250 m can reach them.
export default function useDeliveryLocation(enabled) {
    useEffect(() => {
        if (!enabled || !navigator.geolocation) return;
        let stopped = false;

        const send = () => {
            if (document.visibilityState === 'hidden') return;
            navigator.geolocation.getCurrentPosition(
                ({ coords }) => {
                    if (stopped) return;
                    axios.post(`${import.meta.env.VITE_USER_BASE_URL}/location`, { lat: coords.latitude, lng: coords.longitude }).catch(() => { });
                },
                () => { /* permission denied or unavailable: they simply will not get nearby requests */ },
                { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 }
            );
        };

        send();
        const id = setInterval(send, REFRESH_MS);
        document.addEventListener('visibilitychange', send);
        return () => {
            stopped = true;
            clearInterval(id);
            document.removeEventListener('visibilitychange', send);
        };
    }, [enabled]);
}
