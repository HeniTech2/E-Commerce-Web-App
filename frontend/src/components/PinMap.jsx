import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { pinIcon } from "./LocationPicker";

/** Read-only map that shows one saved delivery pin. */
const PinMap = ({ lat, lng, className = "h-56 w-full md:h-72" }) => {
  const boxRef = useRef(null);

  useEffect(() => {
    if (typeof lat !== "number" || typeof lng !== "number") return;
    const map = L.map(boxRef.current, { scrollWheelZoom: false }).setView([lat, lng], 16);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    return () => map.remove();
  }, [lat, lng]);

  return <div ref={boxRef} className={`relative z-0 ${className}`} />;
};

export default PinMap;