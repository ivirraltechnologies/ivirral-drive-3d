import React, { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export type CameraPreset = 'hero' | 'front' | 'rear' | 'side' | 'interior';

interface CameraRigProps {
  preset: CameraPreset;
  vehicleSlug: string;
}

interface ViewPose {
  pos: [number, number, number];
  target: [number, number, number];
  minDist: number;
  maxDist: number;
}

const DEFAULT_POSES: Record<CameraPreset, ViewPose> = {
  hero: { pos: [4.75, 2.05, 5.1], target: [0, 0.85, 0], minDist: 2.2, maxDist: 11.5 },
  front: { pos: [0.25, 1.28, 5.15], target: [0, 0.86, 0.6], minDist: 2.0, maxDist: 10 },
  rear: { pos: [-1.4, 1.55, -5.25], target: [0, 0.88, -0.35], minDist: 2.0, maxDist: 10 },
  side: { pos: [6.4, 1.48, 0.05], target: [0, 0.88, 0], minDist: 2.4, maxDist: 11 },
  interior: { pos: [0.04, 1.38, -0.78], target: [-0.18, 1.05, 0.85], minDist: 0.15, maxDist: 3.5 },
};

const MPV_POSES: Partial<Record<CameraPreset, ViewPose>> = {
  interior: { pos: [0.06, 1.26, -0.95], target: [-0.16, 0.94, 0.95], minDist: 0.15, maxDist: 3.5 },
};

const SEDAN_POSES: Partial<Record<CameraPreset, ViewPose>> = {
  interior: { pos: [0.04, 1.08, -0.62], target: [-0.16, 0.79, 0.78], minDist: 0.15, maxDist: 3.5 },
};

export const CameraRig: React.FC<CameraRigProps> = ({ preset, vehicleSlug }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const initialMount = useRef(true);

  useEffect(() => {
    const custom =
      vehicleSlug.includes('innova') || vehicleSlug.includes('vellfire') || vehicleSlug.includes('carnival')
        ? MPV_POSES[preset]
        : vehicleSlug.includes('e-class') || vehicleSlug.includes('sedan')
          ? SEDAN_POSES[preset]
          : undefined;
    const basePose = custom ?? DEFAULT_POSES[preset];
    const aspect = size.width / Math.max(1, size.height);
    const portraitScale = preset !== 'interior' && aspect < 0.95 ? Math.min(1.42, 0.95 / Math.max(0.65, aspect)) : 1;
    const pose: ViewPose = {
      ...basePose,
      pos: [basePose.pos[0] * portraitScale, basePose.pos[1] * (1 + (portraitScale - 1) * 0.45), basePose.pos[2] * portraitScale],
    };

    const ctrl = controlsRef.current;
    if (!ctrl) return;

    ctrl.minDistance = pose.minDist;
    ctrl.maxDistance = pose.maxDist;

    if (initialMount.current) {
      initialMount.current = false;
      camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      ctrl.target.set(pose.target[0], pose.target[1], pose.target[2]);
      ctrl.update();
      return;
    }

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(ctrl.target);

    gsap.to(camera.position, {
      x: pose.pos[0],
      y: pose.pos[1],
      z: pose.pos[2],
      duration: 1.05,
      ease: 'power3.inOut',
      onUpdate: () => ctrl.update(),
    });

    gsap.to(ctrl.target, {
      x: pose.target[0],
      y: pose.target[1],
      z: pose.target[2],
      duration: 1.05,
      ease: 'power3.inOut',
      onUpdate: () => ctrl.update(),
    });
  }, [preset, vehicleSlug, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.055}
      maxPolarAngle={preset === 'interior' ? Math.PI * 0.72 : Math.PI / 2 - 0.04}
      minPolarAngle={preset === 'interior' ? 0.35 : 0.14}
      minDistance={preset === 'interior' ? 0.15 : 2.2}
      maxDistance={11.5}
    />
  );
};
