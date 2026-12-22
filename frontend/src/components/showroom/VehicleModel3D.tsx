import React, { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface VehicleModel3DProps {
  url: string;
  paintHex: string;
}

export const VehicleModel3D: React.FC<VehicleModel3DProps> = ({ url, paintHex }) => {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const targetColor = useMemo(() => new THREE.Color(paintHex), [paintHex]);

  // Clone scene & materials per instance so color changes never leak across cached vehicles
  const { clonedScene, paintMaterials, yOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const paints: THREE.MeshStandardMaterial[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => {
            const mat = m.clone();
            if (mat.name.toLowerCase().includes('paintbody') && 'color' in mat) {
              paints.push(mat as THREE.MeshStandardMaterial);
            }
            return mat;
          });
        } else if (mesh.material) {
          const mat = mesh.material.clone();
          if (mat.name.toLowerCase().includes('paintbody') && 'color' in mat) {
            paints.push(mat as THREE.MeshStandardMaterial);
          }
          mesh.material = mat;
        }
      }
    });

    // Align bottom of bounding box exactly to floor y = 0
    const box = new THREE.Box3().setFromObject(clone);
    const offset = Number.isFinite(box.min.y) ? -box.min.y : 0;

    return { clonedScene: clone, paintMaterials: paints, yOffset: offset };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      clonedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    };
  }, [clonedScene]);

  // Smoothly lerp body clearcoat paint & subtle studio breathing reveal
  useFrame((_state, delta) => {
    const step = Math.min(1, delta * 5.2);
    for (const mat of paintMaterials) {
      mat.color.lerp(targetColor, step);
    }
  });

  return (
    <group ref={groupRef} position={[0, yOffset, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
};
