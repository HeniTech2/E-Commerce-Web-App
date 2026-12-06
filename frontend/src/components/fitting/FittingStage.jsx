import { useEffect, useLayoutEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import Mannequin from "./Mannequin";
import Garment from "./Garment";
import { getFitSpec } from "../../lib/fitting";

const TARGET = [0, 0.95, 0];
const POLAR = 1.5; // fixed vertical angle: customers rotate left/right only

// Keeps the whole model (and the pedestal item) in view on any screen shape
function CameraRig({ displayX }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const halfWidth = displayX + 0.5;
    const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(4.4, halfWidth / (tanHalf * aspect));
    camera.position.set(0, TARGET[1] + distance * Math.cos(POLAR), distance * Math.sin(POLAR));
    camera.lookAt(...TARGET);
    camera.updateProjectionMatrix();
  }, [camera, size, displayX]);
  return null;
}

// Lets the page scroll vertically on phones while a horizontal swipe rotates the model
function TouchFix() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.domElement.style.touchAction = "pan-y";
  }, [gl]);
  return null;
}

export default function FittingStage({ outfit, reduceMotion, compact, onInteract }) {
  const displayX = compact ? 0.62 : 0.95;

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 50, position: [0, 1.3, 5] }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <CameraRig displayX={displayX} />

      <ambientLight intensity={0.6} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} />
      {/* procedural studio reflections (no download) so silver and brass look real */}
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.2} position={[0, 3, 4]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[4, 1, 1]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
      </Environment>

      <Mannequin reduceMotion={reduceMotion} />
      {Object.entries(outfit).map(([slot, product]) => (
        <Garment
          key={`${slot}-${product.id || product._id}`}
          product={product}
          slot={getFitSpec(product)}
          reduceMotion={reduceMotion}
          displayX={displayX}
        />
      ))}

      <ContactShadows position={[0, 0.002, 0]} opacity={0.35} scale={6} blur={2.4} far={2} />

      <OrbitControls
        makeDefault
        target={TARGET}
        enablePan={false}
        enableZoom={false}
        enableDamping
        minPolarAngle={POLAR}
        maxPolarAngle={POLAR}
        rotateSpeed={0.8}
        onStart={onInteract}
      />
      <TouchFix />
    </Canvas>
  );
}