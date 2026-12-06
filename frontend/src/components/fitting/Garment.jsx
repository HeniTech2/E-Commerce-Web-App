import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { cldImage } from "../../lib/cloudinary";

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

const DRESS_PROFILE = [
  [0.11, 1.53], [0.175, 1.48], [0.19, 1.38], [0.17, 1.24],
  [0.185, 1.05], [0.235, 0.75], [0.29, 0.42], [0.33, 0.12],
].map(([r, y]) => new THREE.Vector2(r, y));

// NOTE: the material gets a different key once the texture exists. three.js only compiles
// the texture shader when a material is created with a map, so without the key a photo that
// arrives later is loaded but never drawn (the item stays plain white).
function Dress({ image }) {
  const { tex } = useSafeTexture(image, true);
  return (
    <group>
      {/* rotated so the texture seam is at the back */}
      <mesh rotation={[0, Math.PI, 0]}>
        <latheGeometry args={[DRESS_PROFILE, 56]} />
        <meshStandardMaterial
          key={tex ? "textured" : "plain"}
          map={tex}
          color={tex ? "#ffffff" : "#f3ece2"}
          roughness={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* tilet (coloured border) at the hem, a signature of habesha kemis */}
      <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.332, 0.013, 10, 72]} />
        <meshStandardMaterial color="#db2777" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Shawl({ image }) {
  const { tex } = useSafeTexture(image, true);
  return (
    <mesh position={[0, 1.23, 0]}>
      {/* open at the front so it drapes like a gabi */}
      <cylinderGeometry args={[0.305, 0.345, 0.62, 48, 1, true, 0.6, Math.PI * 2 - 1.2]} />
      <meshStandardMaterial
        key={tex ? "textured" : "plain"}
        map={tex}
        color={tex ? "#ffffff" : "#efe6d8"}
        roughness={0.95}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

const NECKLACE_POINTS = [
  [0, 1.44, 0.125], [0.06, 1.47, 0.11], [0.095, 1.52, 0.06], [0.1, 1.55, -0.01],
  [0.07, 1.565, -0.08], [0, 1.57, -0.1], [-0.07, 1.565, -0.08], [-0.1, 1.55, -0.01],
  [-0.095, 1.52, 0.06], [-0.06, 1.47, 0.11],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

function Necklace() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(NECKLACE_POINTS, true), []);
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 80, 0.005, 8, true]} />
        <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.22} />
      </mesh>
      {/* pendant */}
      <mesh position={[0, 1.415, 0.128]}>
        <octahedronGeometry args={[0.02, 0]} />
        <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
}

function Earrings() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.108, 1.72, 0]}>
          <mesh>
            <sphereGeometry args={[0.011, 16, 16]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.03, 0]}>
            <cylinderGeometry args={[0.002, 0.002, 0.045, 8]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.065, 0]} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[0.014, 16, 16]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Bracelet() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.25, 0.97, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.052, 0.007, 10, 40]} />
          <meshStandardMaterial color="#e6e9ee" metalness={0.95} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function Bag() {
  return (
    <group position={[0.3, 0, 0.03]}>
      <RoundedBox args={[0.27, 0.2, 0.1]} radius={0.025} smoothness={4} position={[0, 0.76, 0]}>
        <meshStandardMaterial color="#7c4a2d" roughness={0.55} />
      </RoundedBox>
      {/* strap reaching up to the hand */}
      <mesh position={[0, 0.86, 0]}>
        <torusGeometry args={[0.07, 0.009, 10, 28, Math.PI]} />
        <meshStandardMaterial color="#6a3d24" roughness={0.6} />
      </mesh>
      {/* brass clasp */}
      <mesh position={[0, 0.8, 0.052]}>
        <boxGeometry args={[0.04, 0.025, 0.008]} />
        <meshStandardMaterial color="#d4a017" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

// Items that can't be worn (coffee sets, home decor) stand on a pedestal beside the model.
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