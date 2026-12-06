import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

// A clean ceramic-style mannequin (no skin tone, works for every customer).
// Height is about 1.85 units, feet on y = 0.
const BODY = "#ebe5df";

function Body(props) {
  return <meshStandardMaterial color={BODY} roughness={0.5} metalness={0.05} {...props} />;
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

      {/* round stand under the model */}
      <mesh position={[0, -0.01, 0]}>
        <cylinderGeometry args={[0.55, 0.58, 0.02, 64]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
      </mesh>
    </group>
  );
}