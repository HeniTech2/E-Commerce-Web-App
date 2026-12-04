import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { HiOutlineLocationMarker, HiOutlineTrash } from "react-icons/hi";

// Addis Ababa. The map starts here when there is no pin yet.
const DEFAULT_CENTER = [9.0108, 38.7613];

// A pink pin drawn with CSS/SVG, so no image files are needed.
export const pinIcon = L.divIcon({
  className: "",
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 0C7.2 0 0 7 0 15.7 0 27.5 16 42 16 42s16-14.5 16-26.3C32 7 24.8 0 16 0z" fill="#e11d74"/>
    <circle cx="16" cy="15.5" r="6" fill="#fff"/>
  </svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
});

const round = (n) => Math.round(n * 1e6) / 1e6;

/**
 * Lets the customer drop an exact delivery pin.
 * value:    { lat, lng } or null
 * onChange: called with { lat, lng } or null
 */
const LocationPicker = ({ value, onChange }) => {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Create the map once.
  useEffect(() => {
    const map = L.map(boxRef.current, { scrollWheelZoom: false }).setView(
      value ? [value.lat, value.lng] : DEFAULT_CENTER,
      value ? 16 : 12
    );
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    map.on("click", (e) => {
      onChangeRef.current({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the marker in step with the value.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!value) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const latlng = [value.lat, value.lng];
    if (!markerRef.current) {
      const marker = L.marker(latlng, { icon: pinIcon, draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onChangeRef.current({ lat: round(p.lat), lng: round(p.lng) });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latlng);
    }
  }, [value]);

  const useMyLocation = () => {
    setMessage("");
    if (!navigator.geolocation) {
      setMessage("Your browser can't share your location. Tap the map instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
        onChangeRef.current(next);
        mapRef.current?.setView([next.lat, next.lng], 17);
        setLocating(false);
      },
      () => {
        setMessage("We couldn't get your location. Allow location access, or tap the map instead.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primaryLight/60 px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primaryLight disabled:opacity-60"
        >
          <HiOutlineLocationMarker size={15} />
          {locating ? "Finding you…" : "Use my current location"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-stone transition-colors hover:text-primary"
          >
            <HiOutlineTrash size={15} />
            Remove pin
          </button>
        )}
      </div>

      <div className="relative z-0 overflow-hidden rounded-2xl border border-border bg-blush">
        <div ref={boxRef} className="h-64 w-full md:h-80" />
      </div>

      <p className="mt-2 text-[11px] text-stone">
        {value
          ? "Pin saved. Drag it, or tap the map, to move it."
          : "Tap the map to drop a pin on your door, or use your current location."}
      </p>
      {message && <p className="mt-1 text-[11px] text-danger">{message}</p>}
    </div>
  );
};

export default LocationPicker;