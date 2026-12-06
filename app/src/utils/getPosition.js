// Promise wrapper around the browser location prompt
export default function getPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('This browser cannot share location.'));
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
            (err) => reject(new Error(err.code === 1 ? 'Location permission was blocked. Allow it in the browser and try again.' : 'Could not get your location. Try again.')),
            { enableHighAccuracy: true, timeout: 15000 }
        );
    });
}
