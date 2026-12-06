import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { cldImage } from "../../lib/cloudinary";
import {
  buildDressGeometry,
  buildShawlGeometry,
  buildSleeveGeometry,
  dressZ,
  kemisPalette,
  makeKemisTexture,
  makeShawlTexture,
  makeSleeveTexture,
} from "../../lib/kemis";

/* ───────────────────────── helpers ───────────────────────── */

// Loads the product photo as a texture. Cloudinary photos are resized first (faster, and
// Cloudinary allows WebGL access). If the image can't load (no CORS, offline, missing),
// it returns { tex: null, failed: true } so the caller can show a fallback. It never crashes the scene.
// crop = zoom into the middle of the photo so the fabric pattern fills the garment.
function useSafeTexture(url, crop = false) {
  const [state, setState] = useState({ url: null, tex: null, failed: false });

  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    let loaded = null;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      cldImage(url, { w: 800 }),
      (t) => {
        if (!alive) {
          t.dispose();
          return;
        }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        if (crop) {
          t.repeat.set(0.4, 0.35);
          t.offset.set(0.3, 0.3);
        }
        loaded = t;
        setState({ url, tex: t, failed: false });
      },
      undefined,
      () => {
        console.warn("Fitting room: product image could not be used as a 3D texture:", url);
        if (alive) setState({ url, tex: null, failed: true });
      }
    );
    return () => {
      alive = false;
      if (loaded) loaded.dispose();
    };
  }, [url, crop]);

  // ignore a result that belongs to a previous image
  if (!url) return { tex: null, failed: true };
  if (state.url !== url) return { tex: null, failed: false };
  return { tex: state.tex, failed: state.failed };
}

// Reads the main fabric colour of a product photo (ignores skin tones and pure-white
// studio backgrounds). The 3D dress is painted with this colour instead of wrapping the
// whole photo around it, which used to show pieces of the model's body on the dress.
// If the photo can't be read (no CORS access) it returns null and the caller uses a default.
const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
const looksLikeSkin = (r, g, b) =>
  r > 95 && g > 40 && b > 20 && Math.max(r, g, b) - Math.min(r, g, b) > 15 && Math.abs(r - g) > 15 && r > g && r > b;

function useFabricColor(url) {
  const [state, setState] = useState({ url: null, color: null });

  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!alive) return;
      let color = null;
      try {
        const W = 40;
        const H = 50;
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0, W, H);
        const data = g.getImageData(0, 0, W, H).data;
        const buckets = new Map();
        for (let y = Math.floor(H * 0.15); y < Math.floor(H * 0.85); y++) {
          for (let x = Math.floor(W * 0.2); x < Math.floor(W * 0.8); x++) {
            const i = (y * W + x) * 4;
            const r = data[i];
            const gr = data[i + 1];
            const b = data[i + 2];
            if (looksLikeSkin(r, gr, b)) continue;
            if (Math.min(r, gr, b) > 240) continue; // white studio background
            const key = ((r >> 4) << 8) | ((gr >> 4) << 4) | (b >> 4);
            const e = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
            e.n += 1;
            e.r += r;
            e.g += gr;
            e.b += b;
            buckets.set(key, e);
          }
        }
        let best = null;
        buckets.forEach((e) => {
          if (!best || e.n > best.n) best = e;
        });
        if (best && best.n >= 12) {
          color = `#${toHex(best.r / best.n)}${toHex(best.g / best.n)}${toHex(best.b / best.n)}`;
        }
      } catch {
        color = null;
      }
      setState({ url, color });
    };
    img.onerror = () => alive && setState({ url, color: null });
    img.src = cldImage(url, { w: 120 });
    return () => {
      alive = false;
    };
  }, [url]);

  if (!url || state.url !== url) return null;
  return state.color;
}

// Drawn card (name on a soft pink gradient). Used when a product has no usable photo,
// so the display frame is never an empty white box.
function useNameTexture(label) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 640;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 640);
    grad.addColorStop(0, "#fdeef5");
    grad.addColorStop(1, "#f3c4d9");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = "#be185d";
    g.textAlign = "center";
    g.font = "700 40px sans-serif";
    g.fillText("YUNA", 256, 120);
    g.fillStyle = "#1c1917";
    g.font = "600 38px sans-serif";
    const words = String(label || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach((w) => {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > 420 && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((l, i) => g.fillText(l, 256, 300 + i * 52));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [label]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn("3D model failed to load, using the built-in shape:", error?.message);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// Small "pop" when an item is put on the model
function PopIn({ reduceMotion, children }) {
  const ref = useRef();
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g || reduceMotion) return;
    const s = g.scale.x;
    if (s < 0.999) g.scale.setScalar(Math.min(1, s + (1 - s) * Math.min(1, dt * 9)));
  });
  return (
    <group ref={ref} scale={reduceMotion ? 1 : 0.86}>
      {children}
    </group>
  );
}

/* ───────────────── where things sit on the model ───────────────── */

const ANCHOR = {
  dress: [0, 0.82, 0],
  shawl: [0, 1.3, 0],
  necklace: [0, 1.46, 0.04],
  earrings: [0, 1.72, 0],
  wrist: [0.25, 0.97, 0],
  bag: [0.3, 0.8, 0.03],
};
const TARGET_HEIGHT = { dress: 1.4, shawl: 0.8, necklace: 0.3, earrings: 0.16, wrist: 0.08, bag: 0.45, display: 0.8 };

/* ───────────── real 3D model (.glb) — used when product.model3d exists ───────────── */

function GlbItem({ url, slot }) {
  const { scene } = useGLTF(url);
  const fit = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = TARGET_HEIGHT[slot] / (size.y || 1);
    const grounded = slot === "display";
    return {
      clone,
      scale,
      offset: [-center.x, grounded ? -box.min.y : -center.y, -center.z],
    };
  }, [scene, slot]);

  return (
    <group position={slot === "display" ? [0, 0.1, 0] : ANCHOR[slot]}>
      <group scale={fit.scale}>
        <primitive object={fit.clone} position={fit.offset} />
      </group>
    </group>
  );
}

/* ───────────── built-in shapes (used until a product has a .glb) ───────────── */

// Habesha kemis: cotton dress that follows the body of the mannequin, with the woven
// "tilet" borders (neckline, chest panel, sleeve cuffs and hem). The shape and the fabric
// pattern are made in lib/kemis.js. The cloth colour is read from the product photo.
function useDisposable(thing) {
  useEffect(() => () => thing && thing.dispose && thing.dispose(), [thing]);
  return thing;
}

function Dress({ image }) {
  const fabric = useFabricColor(image);
  const pal = useMemo(() => kemisPalette(fabric), [fabric]);
  const body = useDisposable(useMemo(() => buildDressGeometry(), []));
  const sleeveL = useDisposable(useMemo(() => buildSleeveGeometry(1), []));
  const sleeveR = useDisposable(useMemo(() => buildSleeveGeometry(-1), []));
  const bodyTex = useDisposable(useMemo(() => makeKemisTexture(pal), [pal]));
  const sleeveTex = useDisposable(useMemo(() => makeSleeveTexture(pal), [pal]));
  return (
    <group>
      <mesh geometry={body}>
        <meshStandardMaterial map={bodyTex} roughness={0.92} side={THREE.DoubleSide} />
      </mesh>
      {[sleeveL, sleeveR].map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial map={sleeveTex} roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

// Netela / gabi: thin white cotton wrap over the shoulders, open at the front, with a tilet border
function Shawl({ image }) {
  const fabric = useFabricColor(image);
  const pal = useMemo(() => kemisPalette(fabric), [fabric]);
  const geo = useDisposable(useMemo(() => buildShawlGeometry(), []));
  const tex = useDisposable(useMemo(() => makeShawlTexture(pal), [pal]));
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={tex} roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Chain that rests on the cloth: it hangs from the sides of the neck in a U and
// dips onto the chest at the front
const NECK_Y = 1.572;
const DIP = 0.115;
function Necklace() {
  const curve = useMemo(() => {
    const pts = [];
    const N = 32;
    for (let k = 0; k < N; k++) {
      const th = (k / N) * Math.PI * 2;
      const front = Math.max(0, Math.cos(th)) ** 2;
      const x = 0.088 * Math.sin(th);
      const y = NECK_Y - DIP * front;
      const side = Math.cos(th) >= 0 ? 1 : -1;
      const z = dressZ(y, x, side) + side * 0.006;
      pts.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);
  const pendant = useMemo(() => {
    const y = NECK_Y - DIP;
    return [0, y - 0.02, dressZ(y, 0, 1) + 0.012];
  }, []);
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 120, 0.0045, 8, true]} />
        <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.22} />
      </mesh>
      {/* pendant */}
      <mesh position={pendant}>
        <octahedronGeometry args={[0.02, 0]} />
        <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
}

// Earrings hang from the sides of the head (the model has no ears)
function Earrings() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.088, 1.7, -0.005]}>
          <mesh>
            <sphereGeometry args={[0.011, 16, 16]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
          <mesh position={[s * 0.004, -0.03, 0]}>
            <cylinderGeometry args={[0.002, 0.002, 0.045, 8]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
          <mesh position={[s * 0.004, -0.065, 0]} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[0.014, 16, 16]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Bangles on the bare wrists, just below the sleeve cuffs
function Bracelet() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {[0, 0.016].map((dy) => (
            <mesh key={dy} position={[s * 0.222, 0.835 - dy, 0.015]} rotation={[Math.PI / 2, 0, 0]} scale={[0.85, 1.15, 1]}>
              <torusGeometry args={[0.033, 0.0065, 10, 40]} />
              <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Handbag carried in the model's left hand (+x), hanging outside the skirt
function Bag() {
  const handle = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.275, 0.745, 0.0),
        new THREE.Vector3(0.245, 0.79, 0.0),
        new THREE.Vector3(0.222, 0.83, 0.0),
        new THREE.Vector3(0.262, 0.865, 0.0),
        new THREE.Vector3(0.322, 0.84, 0.0),
        new THREE.Vector3(0.355, 0.78, 0.0),
        new THREE.Vector3(0.355, 0.745, 0.0),
      ]),
    []
  );
  return (
    <group>
      <RoundedBox args={[0.2, 0.17, 0.09]} radius={0.022} smoothness={4} position={[0.315, 0.665, 0]}>
        <meshStandardMaterial color="#7c4a2d" roughness={0.55} />
      </RoundedBox>
      <mesh>
        <tubeGeometry args={[handle, 48, 0.008, 8, false]} />
        <meshStandardMaterial color="#6a3d24" roughness={0.6} />
      </mesh>
      {/* brass clasp */}
      <mesh position={[0.315, 0.725, 0.047]}>
        <boxGeometry args={[0.04, 0.022, 0.008]} />
        <meshStandardMaterial color="#d4a017" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

// Items that can't be worn (coffee sets, home decor) stand on a pedestal beside the model.
// The material gets a different key once the texture exists: three.js only compiles the texture
// shader when a material is created with a map, so without the key a photo that arrives later
// is loaded but never drawn (the frame stays plain white).
function Display({ image, name }) {
  const { tex: photo, failed } = useSafeTexture(image, false);
  const nameTex = useNameTexture(name);
  // photo when it loads; name card when it can't (or there is no photo); cream while loading
  const tex = photo || (failed ? nameTex : null);
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.45;
  });
  return (
    <group>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.3, 0.32, 0.1, 48]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
      </mesh>
      <group ref={ref} position={[0, 0.55, 0]}>
        <RoundedBox args={[0.66, 0.82, 0.025]} radius={0.02} smoothness={4}>
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0135]}>
          <planeGeometry args={[0.6, 0.75]} />
          <meshBasicMaterial key={tex ? "textured" : "plain"} map={tex} color={tex ? "#ffffff" : "#f3ece2"} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function BuiltIn({ slot, image, name }) {
  switch (slot) {
    case "dress": return <Dress image={image} />;
    case "shawl": return <Shawl image={image} />;
    case "necklace": return <Necklace />;
    case "earrings": return <Earrings />;
    case "wrist": return <Bracelet />;
    case "bag": return <Bag />;
    default: return <Display image={image} name={name} />;
  }
}

/* ───────────────────────── public component ───────────────────────── */

export default function Garment({ product, slot, reduceMotion, displayX }) {
  const image = (Array.isArray(product.image) ? product.image : [product.image]).filter(Boolean)[0];
  const builtIn = <BuiltIn slot={slot} image={image} name={product.name} />;

  const body = product.model3d ? (
    <Boundary fallback={builtIn}>
      <Suspense fallback={null}>
        <GlbItem url={product.model3d} slot={slot} />
      </Suspense>
    </Boundary>
  ) : (
    builtIn
  );

  const position = slot === "display" ? [displayX, 0, 0.1] : [0, 0, 0];

  return (
    <group position={position}>
      <PopIn reduceMotion={reduceMotion}>{body}</PopIn>
    </group>
  );
}