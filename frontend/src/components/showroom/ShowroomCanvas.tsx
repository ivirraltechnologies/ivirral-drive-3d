import React, { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { CameraRig, type CameraPreset } from './CameraRig';
import { VehicleModel3D } from './VehicleModel3D';

interface ShowroomCanvasProps {
  modelUrl: string;
  paintHex: string;
  vehicleSlug: string;
  vehicleName: string;
  fallbackImageUrl: string;
  cameraPreset: CameraPreset;
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Gracefully show studio render fallback
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const StudioFloor: React.FC = () => (
  <group>
    {/* Reflective obsidian studio floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
      <circleGeometry args={[18, 64]} />
      <MeshReflectorMaterial
        blur={[260, 80]}
        resolution={256}
        mixBlur={0.9}
        mixStrength={32}
        roughness={0.82}
        depthScale={0.5}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.2}
        color="#0e1015"
        metalness={0.55}
        mirror={0.35}
      />
    </mesh>

    {/* Subtle architectural turntable ring */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
      <ringGeometry args={[3.22, 3.26, 96]} />
      <meshStandardMaterial color="#3c424d" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
      <ringGeometry args={[3.26, 3.285, 96, 1, 0.35, Math.PI * 0.45]} />
      <meshStandardMaterial color="#f96302" emissive="#f96302" emissiveIntensity={1.6} toneMapped={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
      <ringGeometry args={[3.26, 3.285, 96, 1, Math.PI + 0.35, Math.PI * 0.45]} />
      <meshStandardMaterial color="#f96302" emissive="#f96302" emissiveIntensity={1.6} toneMapped={false} />
    </mesh>

    {/* Soft overhead studio light strip visual floating above car */}
    <mesh position={[0, 4.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[5.4, 1.3]} />
      <meshBasicMaterial color="#e8edf5" toneMapped={false} transparent opacity={0.14} />
    </mesh>
  </group>
);

export const ShowroomCanvas: React.FC<ShowroomCanvasProps> = ({
  modelUrl,
  paintHex,
  vehicleSlug,
  vehicleName,
  fallbackImageUrl,
  cameraPreset,
}) => {
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    setContextLost(false);
  }, [modelUrl]);

  const fallback = (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <img
        src={fallbackImageUrl}
        alt={vehicleName}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <div className="canvas-note" style={{ position: 'absolute', top: 62, left: 16 }}>
        Studio photograph preview (WebGL unavailable)
      </div>
    </div>
  );

  if (contextLost) return fallback;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 38, near: 0.1, far: 80, position: [4.75, 2.05, 5.1] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <color attach="background" args={['#090a0e']} />
        <fog attach="fog" args={['#090a0e', 11, 26]} />

        {/* Zero-network local HDR studio lightboxes for authentic car clearcoat reflections */}
        <Environment resolution={256} frames={1} environmentIntensity={0.95}>
          <Lightformer form="rect" intensity={3.2} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 3.6, 1]} color="#f4f7fc" />
          <Lightformer form="rect" intensity={2.4} position={[7, 3.5, 4]} rotation={[0, -Math.PI / 2.6, 0]} scale={[8, 2.4, 1]} color="#dbe3f0" />
          <Lightformer form="rect" intensity={2.0} position={[-7, 3.2, -3]} rotation={[0, Math.PI / 2.4, 0]} scale={[9, 2.2, 1]} color="#cfd7e6" />
          <Lightformer form="rect" intensity={1.8} position={[-3.5, 1.4, -7.5]} rotation={[0, 0, 0]} scale={[7, 0.8, 1]} color="#f96302" />
          <Lightformer form="ring" intensity={1.2} position={[0, 5, 7]} scale={5} color="#ffffff" />
        </Environment>

        {/* Sculpted luxury studio lights */}
        <ambientLight intensity={0.28} />
        <hemisphereLight args={['#dce4f2', '#171310', 0.45]} />
        <directionalLight
          position={[5.5, 8.5, 6.2]}
          intensity={2.6}
          color="#f7f9fc"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={22}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
          shadow-bias={-0.0004}
        />
        <spotLight position={[-6.5, 4.2, -5.5]} intensity={62} angle={0.55} penumbra={0.9} color="#ff8a3d" />
        <pointLight position={[0, 1.55, 0]} intensity={1.8} distance={4.2} color="#dce8ff" />

        <Suspense fallback={null}>
          <VehicleModel3D url={modelUrl} paintHex={paintHex} />
        </Suspense>

        <ContactShadows position={[0, 0.01, 0]} opacity={0.62} scale={9} blur={1.9} far={3.2} color="#000000" />
        <StudioFloor />
        <CameraRig preset={cameraPreset} vehicleSlug={vehicleSlug} />
      </Canvas>
    </WebGLErrorBoundary>
  );
};
