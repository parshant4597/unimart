import { useEffect } from 'react';
import axios from 'axios';

const SEND_EVERY_MS = 15 * 1000;

// While a student has "Earn coins" on, keep their position fresh on the server (every 15 s) so
// delivery requests from shops within 250 m can reach them.
// One continuous location watch is much lighter than asking for a fresh GPS fix every time.
export default function useDeliveryLocation(enabled) {
    useEffect(() => {
        if (!enabled || !navigator.geolocation) return;
        let latest = null;
        let lastSentAt = 0;

        const send = () => {
            if (!latest) return;
            lastSentAt = Date.now();
            axios.post(`${import.meta.env.VITE_USER_BASE_URL}/location`, latest).catch(() => { });
        };

        const watchId = navigator.geolocation.watchPosition(
            ({ coords }) => {
                latest = { lat: coords.latitude, lng: coords.longitude };
                if (Date.now() - lastSentAt >= SEND_EVERY_MS) send(); // first fix goes out straight away
            },
            () => { /* permission denied or unavailable: they simply will not get nearby requests */ },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 }
        );
        // The watch only fires when the person moves, so also repeat the last known spot
        const timer = setInterval(send, SEND_EVERY_MS);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            clearInterval(timer);
        };
    }, [enabled]);
}
