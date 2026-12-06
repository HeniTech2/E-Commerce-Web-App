import { Component, Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

// The model. Put a human 3D model at frontend/public/models/human.glb
// (or set VITE_HUMAN_MODEL_URL to another address). If the file is missing or broken,
// the built-in ceramic mannequin below is shown instead, so the page never breaks.
const HUMAN_URL = import.meta.env.VITE_HUMAN_MODEL_URL || "/models/human.glb";
const HEIGHT = 1.85; // the model is resized to this height, feet on y = 0

// A clean ceramic-style mannequin (no skin tone, works for every customer).
// Height is about 1.85 units, feet on y = 0.
const BODY = "#ebe5df";

function Body(props) {
  return <meshStandardMaterial color={BODY} roughness={0.5} metalness={0.05} {...props} />;
}

function ProceduralBody() {
  return (
    <group>
      {/* head + neck */}
      <mesh position={[0, 1.73, 0]} scale={[1, 1.15, 1.02]}>
        <sphereGeometry args={[0.105, 32, 32]} />
        <Body />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.042, 0.05, 0.12, 20]} />
        <Body />
      </mesh>

      {/* shoulders + torso + hips */}
      <mesh position={[0, 1.5, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.055, 0.36, 8, 16]} />
        <Body />
      </mesh>
      <mesh position={[0, 1.2, 0]} scale={[1, 1, 0.75]}>
        <capsuleGeometry args={[0.15, 0.38, 8, 24]} />
        <Body />
      </mesh>
      <mesh position={[0, 0.97, 0]} scale={[1.15, 0.9, 0.8]}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <Body />
      </mesh>

      {/* arms */}
      {[-1, 1].map((s) => (
        <mesh key={`arm${s}`} position={[s * 0.25, 1.22, 0]} rotation={[0, 0, s * 0.05]}>
          <capsuleGeometry args={[0.045, 0.5, 8, 16]} />
          <Body />
        </mesh>
      ))}

      {/* legs */}
      {[-1, 1].map((s) => (
        <mesh key={`leg${s}`} position={[s * 0.09, 0.48, 0]}>
          <capsuleGeometry args={[0.065, 0.74, 8, 16]} />
          <Body />
        </mesh>
      ))}

      {/* feet */}
      {[-1, 1].map((s) => (
        <mesh key={`foot${s}`} position={[s * 0.09, 0.035, 0.05]} scale={[1, 0.6, 1.8]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <Body />
        </mesh>
      ))}
    </group>
  );
}

// Real human model (.glb): centred, feet on the floor, resized to HEIGHT
function HumanModel({ url }) {
  const { scene } = useGLTF(url);
  const fit = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateWorldMatrix(true, true);
    clone.traverse((o) => {
      if (o.isMesh) o.frustumCulled = false; // animated/skinned meshes can vanish otherwise
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    return {
      clone,
      scale: HEIGHT / (size.y || 1),
      offset: [-center.x, -box.min.y, -center.z],
    };
  }, [scene]);

  return (
    <group scale={fit.scale}>
      <primitive object={fit.clone} position={fit.offset} />
    </group>
  );
}

// If the .glb is missing or broken, show the built-in mannequin instead of crashing
class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn("Fitting room: human model could not be loaded, using the built-in mannequin:", error?.message);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function Mannequin({ reduceMotion }) {
  const ref = useRef();

  // Very small "breathing" motion so the model feels alive
  useFrame(({ clock }) => {
    if (reduceMotion || !ref.current) return;
    ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.4) * 0.003;
  });

  return (
    <group ref={ref}>
      <ModelBoundary fallback={<ProceduralBody />}>
        <Suspense fallback={<ProceduralBody />}>
          <HumanModel url={HUMAN_URL} />
        </Suspense>
      </ModelBoundary>

      {/* round stand under the model (sits just below y = 0 so it never flickers against the model's own base plate) */}
      <mesh position={[0, -0.016, 0]}>
        <cylinderGeometry args={[0.55, 0.58, 0.02, 64]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
      </mesh>
    </group>
  );
}