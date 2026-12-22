#!/usr/bin/env node
/**
 * Generates real binary glTF 2.0 (.glb) studio 3D vehicle models for IVIRRAL DRIVE:
 *   - frontend/public/models/mahindra-thar-roxx.glb
 *   - frontend/public/models/toyota-innova-crysta.glb
 *   - frontend/public/models/luxury-sedan-studio.glb
 *
 * Uses Three.js procedural extruded automotive silhouettes, wheel assemblies,
 * LED optics, chrome/cladding trim, and detailed cabin interiors so the 360°
 * showroom and Interior camera preset render cleanly offline.
 *
 * Named materials (e.g. `PaintBody`) allow live clearcoat color switching in R3F.
 * Run: node scripts/generate-vehicle-glbs.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const THREE_DIR = path.join(ROOT, 'frontend', 'node_modules', 'three');

// Minimal FileReader polyfill for Three.js GLTFExporter in Node 22
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    constructor() {
      this.result = null;
      this.onload = null;
      this.onloadend = null;
      this.onerror = null;
    }
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        })
        .catch((err) => this.onerror?.(err));
    }
    readAsDataURL(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          const mime = blob.type || 'application/octet-stream';
          this.result = `data:${mime};base64,${b64}`;
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        })
        .catch((err) => this.onerror?.(err));
    }
  };
}

const THREE = await import(pathToFileURL(path.join(THREE_DIR, 'build', 'three.module.js')).href);
const { GLTFExporter } = await import(
  pathToFileURL(path.join(THREE_DIR, 'examples', 'jsm', 'exporters', 'GLTFExporter.js')).href
);

const OUT_DIR = path.join(ROOT, 'frontend', 'public', 'models');
fs.mkdirSync(OUT_DIR, { recursive: true });

function makeMaterials(paintHex, roofHex, leatherHex = 0x201a17, caliperHex = 0xf96302) {
  return {
    paint: new THREE.MeshPhysicalMaterial({
      name: 'PaintBody',
      color: paintHex,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
    roof: new THREE.MeshPhysicalMaterial({
      name: 'RoofTop',
      color: roofHex,
      metalness: 0.35,
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
    }),
    chrome: new THREE.MeshStandardMaterial({
      name: 'ChromeTrim',
      color: 0xdce2ea,
      metalness: 0.96,
      roughness: 0.12,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      name: 'DarkMetal',
      color: 0x22262e,
      metalness: 0.85,
      roughness: 0.28,
    }),
    cladding: new THREE.MeshStandardMaterial({
      name: 'MatteCladding',
      color: 0x16181c,
      metalness: 0.08,
      roughness: 0.84,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      name: 'GlassTinted',
      color: 0x0b1016,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.0,
      transparent: true,
      opacity: 0.44,
      ior: 1.5,
      reflectivity: 0.9,
      side: THREE.DoubleSide,
    }),
    rubber: new THREE.MeshStandardMaterial({
      name: 'TireRubber',
      color: 0x131417,
      metalness: 0.02,
      roughness: 0.9,
    }),
    alloy: new THREE.MeshStandardMaterial({
      name: 'AlloyRim',
      color: 0xc2c8d2,
      metalness: 0.92,
      roughness: 0.2,
    }),
    rotor: new THREE.MeshStandardMaterial({
      name: 'BrakeRotor',
      color: 0x767c87,
      metalness: 0.88,
      roughness: 0.35,
    }),
    caliper: new THREE.MeshStandardMaterial({
      name: 'BrakeCaliper',
      color: caliperHex,
      metalness: 0.45,
      roughness: 0.32,
    }),
    headlight: new THREE.MeshStandardMaterial({
      name: 'HeadlightLED',
      color: 0xffffff,
      emissive: 0xeef5ff,
      emissiveIntensity: 3.2,
      roughness: 0.1,
    }),
    headlightHousing: new THREE.MeshStandardMaterial({
      name: 'HeadlightHousing',
      color: 0x101216,
      metalness: 0.8,
      roughness: 0.2,
    }),
    taillight: new THREE.MeshStandardMaterial({
      name: 'TaillightLED',
      color: 0xff1f1f,
      emissive: 0xe51515,
      emissiveIntensity: 2.6,
      roughness: 0.15,
    }),
    orangeAccent: new THREE.MeshStandardMaterial({
      name: 'OrangeAccent',
      color: 0xf96302,
      emissive: 0x802b00,
      emissiveIntensity: 0.4,
      metalness: 0.55,
      roughness: 0.28,
    }),
    amber: new THREE.MeshStandardMaterial({
      name: 'AmberMarker',
      color: 0xff8a1a,
      emissive: 0xff6b00,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    leather: new THREE.MeshStandardMaterial({
      name: 'InteriorLeather',
      color: leatherHex,
      metalness: 0.05,
      roughness: 0.68,
    }),
    dash: new THREE.MeshStandardMaterial({
      name: 'InteriorDash',
      color: 0x17191e,
      metalness: 0.1,
      roughness: 0.62,
    }),
    woodTrim: new THREE.MeshStandardMaterial({
      name: 'InteriorAccent',
      color: 0x3b2618,
      metalness: 0.25,
      roughness: 0.32,
    }),
    screen: new THREE.MeshStandardMaterial({
      name: 'ScreenGlow',
      color: 0x151a24,
      emissive: 0x2a669f,
      emissiveIntensity: 1.35,
      roughness: 0.12,
    }),
  };
}

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, rt, rb, h, segs, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, segs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Extrudes a 2D side-profile Shape (in Z-Y plane where shape X = car Z front-to-back,
 * shape Y = car Y height) symmetrically along X to width `w`.
 */
function extrudeSideProfile(points, width, bevel, mat, curveSegments = 8) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.05, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments,
  });
  // Rotate so shape X maps to +Z (forward) and extrusion depth centers on X=0
  geo.translate(0, 0, -innerDepth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a realistic multi-spoke wheel assembly centered at local origin,
 * axle aligned along the X axis.
 */
function buildWheel(mats, radius, width, spokeCount = 5, isLeft = true) {
  const wheel = new THREE.Group();
  const outSign = isLeft ? 1 : -1;

  // Outer sidewall lip & hollow rubber tire ring (never occludes spokes/calipers!)
  const rimR = radius * 0.64;
  const tireShape = new THREE.Shape();
  tireShape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const rimHole = new THREE.Path();
  rimHole.absarc(0, 0, rimR * 0.96, 0, Math.PI * 2, true);
  tireShape.holes.push(rimHole);
  const tireGeo = new THREE.ExtrudeGeometry(tireShape, {
    depth: width * 0.86,
    bevelEnabled: true,
    bevelThickness: width * 0.07,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 36,
  });
  tireGeo.translate(0, 0, -(width * 0.86) / 2);
  tireGeo.rotateY(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tread = new THREE.Mesh(tireGeo, mats.rubber);
  tread.castShadow = true;
  tread.receiveShadow = true;
  wheel.add(tread);

  for (const s of [-1, 1]) {
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.81, (radius - rimR) * 0.2, 10, 36),
      mats.rubber
    );
    lip.rotation.y = Math.PI / 2;
    lip.position.x = s * (width * 0.42);
    wheel.add(lip);
  }

  // Alloy barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR, rimR, width * 0.86, 32),
    mats.darkMetal
  );
  barrel.rotation.z = Math.PI / 2;
  wheel.add(barrel);

  // Outer machined rim ring
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.96, 0.02, 10, 32), mats.alloy);
  rimRing.rotation.y = Math.PI / 2;
  rimRing.position.x = outSign * (width * 0.44);
  wheel.add(rimRing);

  // Spokes
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, rimR * 0.9, 0.045), mats.alloy);
    spoke.position.x = outSign * (width * 0.42);
    spoke.position.y = Math.sin(angle) * (rimR * 0.46);
    spoke.position.z = Math.cos(angle) * (rimR * 0.46);
    spoke.rotation.x = -(angle - Math.PI / 2);
    wheel.add(spoke);

    // Secondary thin Y-spoke split for luxury turbine feel
    if (spokeCount >= 6) {
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, rimR * 0.78, 0.022), mats.chrome);
      const a2 = angle + 0.14;
      s2.position.x = outSign * (width * 0.415);
      s2.position.y = Math.sin(a2) * (rimR * 0.48);
      s2.position.z = Math.cos(a2) * (rimR * 0.48);
      s2.rotation.x = -(a2 - Math.PI / 2);
      wheel.add(s2);
    }
  }

  // Center hub cap + lug bolts
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.06, 20), mats.darkMetal);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = outSign * (width * 0.435);
  wheel.add(hub);

  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 20), mats.orangeAccent);
  capRing.rotation.y = Math.PI / 2;
  capRing.position.x = outSign * (width * 0.468);
  wheel.add(capRing);

  // Brake rotor & molten-orange caliper inside wheel
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.74, rimR * 0.74, 0.04, 24), mats.rotor);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = outSign * (width * 0.18);
  wheel.add(rotor);

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.075, rimR * 0.46, 0.12), mats.caliper);
  caliper.position.set(outSign * (width * 0.22), rimR * 0.18, -rimR * 0.56);
  wheel.add(caliper);

  return wheel;
}

function buildSeat(mats, width = 0.48, height = 0.62, hasArmrest = false) {
  const g = new THREE.Group();
  // Cushion
  addBox(g, width, 0.12, 0.48, mats.leather, 0, 0.06, 0);
  // Side bolsters
  addBox(g, 0.08, 0.15, 0.46, mats.leather, -width / 2 + 0.03, 0.08, 0);
  addBox(g, 0.08, 0.15, 0.46, mats.leather, width / 2 - 0.03, 0.08, 0);
  // Backrest (reclined backward toward -Z)
  const back = new THREE.Group();
  back.position.set(0, 0.12, -0.21);
  back.rotation.x = -0.2;
  addBox(back, width * 0.94, height, 0.11, mats.leather, 0, height / 2, 0);
  addBox(back, 0.07, height * 0.85, 0.14, mats.leather, -width / 2 + 0.04, height * 0.46, 0.03);
  addBox(back, 0.07, height * 0.85, 0.14, mats.leather, width / 2 - 0.04, height * 0.46, 0.03);
  // Headrest
  addBox(back, width * 0.48, 0.17, 0.1, mats.leather, 0, height + 0.11, 0.01);
  g.add(back);
  if (hasArmrest) {
    addBox(g, 0.07, 0.07, 0.34, mats.leather, -width / 2 - 0.04, 0.28, -0.02);
    addBox(g, 0.07, 0.07, 0.34, mats.leather, width / 2 + 0.04, 0.28, -0.02);
  }
  return g;
}

function buildInterior(mats, cfg) {
  const { floorY, dashZ, dashY, seatWidth, frontSeatZ, rearSeatZ, thirdRowZ, cabinWidth, woodAccent } = cfg;
  const interior = new THREE.Group();
  interior.name = 'CabinInterior';

  // Floor carpet
  addBox(interior, cabinWidth - 0.06, 0.05, 2.7, mats.cladding, 0, floorY, -0.15);

  // Dashboard fascia
  addBox(interior, cabinWidth - 0.06, 0.34, 0.56, mats.dash, 0, dashY, dashZ);
  addBox(interior, cabinWidth - 0.08, 0.06, 0.34, woodAccent ? mats.woodTrim : mats.darkMetal, 0, dashY + 0.12, dashZ - 0.16);

  // Infotainment touchscreen (centered, facing -Z toward passengers)
  addBox(interior, 0.36, 0.19, 0.025, mats.darkMetal, 0, dashY + 0.2, dashZ - 0.27);
  addBox(interior, 0.33, 0.16, 0.01, mats.screen, 0, dashY + 0.2, dashZ - 0.286);

  // Digital driver cluster (RHD — India right side is -X facing +Z!)
  const driverX = -0.38;
  addBox(interior, 0.28, 0.13, 0.025, mats.darkMetal, driverX, dashY + 0.16, dashZ - 0.27);
  addBox(interior, 0.25, 0.1, 0.01, mats.screen, driverX, dashY + 0.16, dashZ - 0.286);

  // Steering wheel & column (right-hand drive for Indian market!)
  const column = new THREE.Group();
  column.position.set(driverX, dashY + 0.06, dashZ - 0.43);
  column.rotation.x = 0.34;
  addCylinder(column, 0.032, 0.036, 0.22, 12, mats.dash, 0, 0, 0.1, Math.PI / 2, 0, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.021, 10, 28), mats.leather);
  rim.castShadow = true;
  column.add(rim);
  addCylinder(column, 0.058, 0.058, 0.04, 16, mats.dash, 0, 0, 0, Math.PI / 2, 0, 0);
  // 3 spokes
  addBox(column, 0.32, 0.032, 0.02, mats.alloy, 0, 0, 0);
  addBox(column, 0.032, 0.16, 0.02, mats.alloy, 0, -0.08, 0);
  // Orange top-center marker on SUV wheel
  if (!woodAccent) {
    addBox(column, 0.024, 0.045, 0.048, mats.orangeAccent, 0, 0.17, 0);
  }
  interior.add(column);

  // Center console + gear shifter
  addBox(interior, 0.24, 0.26, 1.05, mats.dash, 0, floorY + 0.22, frontSeatZ + 0.18);
  addCylinder(interior, 0.018, 0.026, 0.14, 12, mats.chrome, 0, floorY + 0.42, dashZ - 0.56);
  addBox(interior, 0.055, 0.04, 0.07, mats.leather, 0, floorY + 0.5, dashZ - 0.56);

  // Front bucket seats
  const fL = buildSeat(mats, seatWidth, 0.58, false);
  fL.position.set(0.39, floorY + 0.18, frontSeatZ);
  interior.add(fL);

  const fR = buildSeat(mats, seatWidth, 0.58, false);
  fR.position.set(-0.39, floorY + 0.18, frontSeatZ);
  interior.add(fR);

  // 2nd Row (Captain seats for MPV, sculpted bench for SUV/Sedan)
  if (thirdRowZ !== null) {
    const cL = buildSeat(mats, 0.46, 0.6, true);
    cL.position.set(0.38, floorY + 0.22, rearSeatZ);
    interior.add(cL);
    const cR = buildSeat(mats, 0.46, 0.6, true);
    cR.position.set(-0.38, floorY + 0.22, rearSeatZ);
    interior.add(cR);

    // 3rd row bench
    addBox(interior, cabinWidth - 0.26, 0.14, 0.44, mats.leather, 0, floorY + 0.3, thirdRowZ);
    addBox(interior, cabinWidth - 0.26, 0.48, 0.11, mats.leather, 0, floorY + 0.58, thirdRowZ - 0.22, -0.15, 0, 0);
  } else {
    addBox(interior, cabinWidth - 0.24, 0.14, 0.48, mats.leather, 0, floorY + 0.26, rearSeatZ);
    addBox(interior, cabinWidth - 0.24, 0.52, 0.12, mats.leather, 0, floorY + 0.56, rearSeatZ - 0.22, -0.18, 0, 0);
    for (const hx of [-0.42, 0.42]) {
      addBox(interior, 0.22, 0.15, 0.09, mats.leather, hx, floorY + 0.88, rearSeatZ - 0.28);
    }
  }

  return interior;
}

/**
 * 1) Mahindra Thar ROXX (5-door bold luxury SUV)
 * Dimensions approx: L 4.43m, W 1.87m, H 1.92m, Wheelbase 2.85m
 */
function buildMahindraTharRoxx() {
  const root = new THREE.Group();
  root.name = 'MahindraTharRoxx';
  const mats = makeMaterials(0x2a2f38, 0x171a20, 0x9b6543, 0xf96302); // mocha-tan cabin + molten orange calipers

  const wheelR = 0.41;
  const wheelW = 0.27;
  const frontZ = 1.42;
  const rearZ = -1.42;
  const trackHalfX = 0.83;

  // Lower chassis underbody
  addBox(root, 1.56, 0.16, 3.85, mats.cladding, 0, 0.46, 0.02);

  // Lower body shell (boxy muscular hood + doors)
  const lowerProfile = [
    [-1.92, 0.54],
    [1.96, 0.54],
    [2.02, 0.86],
    [1.98, 1.13],
    [0.82, 1.18],
    [-1.88, 1.16],
    [-1.95, 0.82],
  ];
  root.add(extrudeSideProfile(lowerProfile, 1.78, 0.055, mats.paint));

  // Upper cabin frame pillars (hollow-ish visual using rear roof + C/B/A pillars around tinted glass)
  // Roof slab with subtle bevel
  addBox(root, 1.7, 0.09, 2.58, mats.roof, 0, 1.87, -0.58);
  // Panoramic sunroof insert
  addBox(root, 1.18, 0.03, 1.38, mats.glass, 0, 1.915, -0.45);
  // Roof rails
  for (const s of [-1, 1]) {
    addBox(root, 0.045, 0.045, 2.1, mats.darkMetal, s * 0.72, 1.935, -0.62);
    for (const pz of [-1.52, -0.62, 0.28]) {
      addBox(root, 0.055, 0.055, 0.08, mats.cladding, s * 0.72, 1.9, pz);
    }
  }

  // Pillars: A (raked slightly), B, C, D (rear quarter)
  for (const s of [-1, 1]) {
    const px = s * 0.81;
    // A-pillar
    addBox(root, 0.085, 0.78, 0.1, mats.paint, px, 1.52, 0.68, -0.26, 0, 0);
    // B-pillar
    addBox(root, 0.08, 0.72, 0.11, mats.darkMetal, px, 1.52, -0.18);
    // C-pillar
    addBox(root, 0.08, 0.72, 0.12, mats.paint, px, 1.52, -1.04);
    // D-pillar solid corner
    addBox(root, 0.1, 0.72, 0.22, mats.paint, px, 1.52, -1.78);
    // Window side glass panes
    addBox(root, 0.02, 0.62, 0.76, mats.glass, s * 0.82, 1.51, 0.22);
    addBox(root, 0.02, 0.62, 0.75, mats.glass, s * 0.82, 1.51, -0.61);
    addBox(root, 0.02, 0.56, 0.58, mats.glass, s * 0.82, 1.53, -1.4);
  }
  // Windshield & rear glass
  addBox(root, 1.54, 0.74, 0.025, mats.glass, 0, 1.52, 0.68, -0.26, 0, 0);
  addBox(root, 1.54, 0.64, 0.025, mats.glass, 0, 1.52, -1.87);

  // Rear solid tailgate lower + beltline
  addBox(root, 1.72, 0.62, 0.1, mats.paint, 0, 0.86, -1.9);

  // Sculpted hood bulge & latches
  addBox(root, 1.18, 0.08, 1.08, mats.paint, 0, 1.21, 1.38);
  for (const s of [-1, 1]) {
    addBox(root, 0.08, 0.04, 0.14, mats.cladding, s * 0.68, 1.18, 1.66);
  }

  // Iconic 6-slot vertical front grille
  addBox(root, 1.04, 0.42, 0.08, mats.cladding, 0, 0.94, 2.01);
  for (let i = 0; i < 6; i++) {
    const gx = -0.375 + i * 0.15;
    addBox(root, 0.095, 0.34, 0.06, mats.darkMetal, gx, 0.94, 2.035);
    addBox(root, 0.02, 0.32, 0.015, mats.chrome, gx + 0.038, 0.94, 2.065);
  }
  // Orange subtle badge bar on grille
  addBox(root, 0.18, 0.024, 0.02, mats.orangeAccent, 0, 1.12, 2.065);

  // Iconic round circular LED DRL headlights seated cleanly proud of fascia
  for (const s of [-1, 1]) {
    const hx = s * 0.68;
    addCylinder(root, 0.132, 0.132, 0.055, 28, mats.headlightHousing, hx, 0.94, 2.045, Math.PI / 2, 0, 0);
    const drl = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.017, 12, 32), mats.headlight);
    drl.position.set(hx, 0.94, 2.082);
    root.add(drl);
    // Projector center bulb
    addCylinder(root, 0.046, 0.046, 0.032, 18, mats.headlight, hx, 0.94, 2.075, Math.PI / 2, 0, 0);
    // Amber side marker on fender
    addBox(root, 0.03, 0.035, 0.12, mats.amber, s * 0.93, 0.94, 1.54);
  }

  // Rugged front & rear off-road bumpers + silver skid plate + molten-orange tow hooks
  addBox(root, 1.94, 0.24, 0.28, mats.cladding, 0, 0.56, 2.04);
  addBox(root, 0.92, 0.14, 0.14, mats.alloy, 0, 0.45, 2.13, 0.35, 0, 0);
  for (const s of [-1, 1]) {
    // Fog lamps
    addCylinder(root, 0.055, 0.055, 0.04, 16, mats.headlight, s * 0.68, 0.56, 2.18, Math.PI / 2, 0, 0);
    // Orange recovery tow hooks
    addBox(root, 0.07, 0.065, 0.12, mats.orangeAccent, s * 0.44, 0.51, 2.19);
  }
  // Rear bumper
  addBox(root, 1.92, 0.22, 0.24, mats.cladding, 0, 0.56, -2.01);
  addBox(root, 0.88, 0.12, 0.08, mats.alloy, 0, 0.48, -2.11);

  // Flared muscular wheel arch fenders & side running boards
  for (const s of [-1, 1]) {
    for (const wz of [frontZ, rearZ]) {
      addBox(root, 0.19, 0.11, 0.96, mats.cladding, s * 0.92, 0.93, wz);
      addBox(root, 0.19, 0.36, 0.12, mats.cladding, s * 0.92, 0.72, wz + 0.48, -0.35, 0, 0);
      addBox(root, 0.19, 0.36, 0.12, mats.cladding, s * 0.92, 0.72, wz - 0.48, 0.35, 0, 0);
      // Wheel well inner liner dark backing
      addBox(root, 0.36, 0.52, 0.94, mats.cladding, s * 0.72, 0.68, wz);
    }
    // Side steps
    addBox(root, 0.18, 0.05, 1.9, mats.darkMetal, s * 0.92, 0.44, 0);
    addBox(root, 0.04, 0.02, 1.82, mats.chrome, s * 0.99, 0.46, 0);
    // Side wing mirrors
    addBox(root, 0.16, 0.05, 0.07, mats.cladding, s * 0.94, 1.24, 0.55);
    addBox(root, 0.16, 0.16, 0.12, mats.paint, s * 1.04, 1.29, 0.53);
    // Door handles
    for (const hz of [0.05, -0.82]) {
      addBox(root, 0.04, 0.045, 0.16, mats.cladding, s * 0.91, 1.07, hz);
    }
  }

  // Rear LED signature taillights
  for (const s of [-1, 1]) {
    addBox(root, 0.14, 0.28, 0.08, mats.headlightHousing, s * 0.79, 0.92, -1.96);
    addBox(root, 0.09, 0.22, 0.03, mats.taillight, s * 0.79, 0.92, -2.0);
  }

  // Signature tailgate-mounted full-size spare wheel
  const spare = buildWheel(mats, 0.38, 0.24, 5, true);
  spare.rotation.y = -Math.PI / 2;
  spare.position.set(0.08, 1.05, -2.06);
  root.add(spare);
  addCylinder(root, 0.16, 0.16, 0.06, 20, mats.darkMetal, 0.08, 1.05, -2.21, Math.PI / 2, 0, 0);

  // 4 Road wheels resting cleanly at y = 0 (center y = wheelR)
  const positions = [
    [trackHalfX, wheelR, frontZ, true],
    [-trackHalfX, wheelR, frontZ, false],
    [trackHalfX, wheelR, rearZ, true],
    [-trackHalfX, wheelR, rearZ, false],
  ];
  for (const [wx, wy, wz, isLeft] of positions) {
    const w = buildWheel(mats, wheelR, wheelW, 5, isLeft);
    w.position.set(wx, wy, wz);
    root.add(w);
  }

  // Cabin interior
  root.add(
    buildInterior(mats, {
      floorY: 0.62,
      dashZ: 0.44,
      dashY: 1.08,
      seatWidth: 0.48,
      frontSeatZ: -0.05,
      rearSeatZ: -1.0,
      thirdRowZ: null,
      cabinWidth: 1.56,
      woodAccent: false,
    })
  );

  return root;
}

/**
 * 2) Toyota Innova Crysta (Executive 7-seater luxury MPV)
 * Dimensions approx: L 4.73m, W 1.83m, H 1.79m, Wheelbase 2.75m
 */
function buildToyotaInnovaCrysta() {
  const root = new THREE.Group();
  root.name = 'ToyotaInnovaCrysta';
  const mats = makeMaterials(0x9ea6b2, 0x22262e, 0x241f1c, 0xd8dce3); // liquid silver + dark leather + silver calipers

  const wheelR = 0.35;
  const wheelW = 0.23;
  const frontZ = 1.44;
  const rearZ = -1.34;
  const trackHalfX = 0.8;

  // Lower body sculpted wedge/MPV profile
  const lowerProfile = [
    [-2.26, 0.34],
    [2.16, 0.34],
    [2.32, 0.56],
    [2.28, 0.84],
    [1.68, 1.02],
    [1.12, 1.08],
    [-2.14, 1.12],
    [-2.32, 0.78],
  ];
  root.add(extrudeSideProfile(lowerProfile, 1.78, 0.075, mats.paint));

  // Swept aerodynamic roof shell
  const roofProfile = [
    [-2.12, 1.72],
    [-0.1, 1.76],
    [0.52, 1.72],
    [1.12, 1.16],
    [0.42, 1.16],
    [-2.04, 1.18],
  ];
  // Roof cap slab only (hollow glass cabin underneath)
  addBox(root, 1.58, 0.075, 2.72, mats.paint, 0, 1.73, -0.78);
  // Subtle curved roof front transition
  addBox(root, 1.54, 0.07, 0.34, mats.paint, 0, 1.7, 0.64, 0.18, 0, 0);
  // Rear spoiler
  addBox(root, 1.52, 0.06, 0.26, mats.paint, 0, 1.75, -2.18, -0.1, 0, 0);
  // Shark fin antenna
  addBox(root, 0.045, 0.1, 0.18, mats.darkMetal, 0, 1.81, -1.78, -0.25, 0, 0);

  // Raked windshield & rear hatch glass
  addBox(root, 1.52, 0.86, 0.025, mats.glass, 0, 1.41, 0.92, -0.68, 0, 0);
  addBox(root, 1.48, 0.62, 0.025, mats.glass, 0, 1.41, -2.14, 0.2, 0, 0);

  // Greenhouse side pillars + chrome beltline
  for (const s of [-1, 1]) {
    const px = s * 0.78;
    // A-pillar raked sharply
    addBox(root, 0.08, 0.88, 0.1, mats.paint, px, 1.41, 0.92, -0.68, 0, 0);
    // B & C pillars blacked out
    addBox(root, 0.06, 0.62, 0.12, mats.cladding, px, 1.42, -0.05);
    addBox(root, 0.06, 0.62, 0.12, mats.cladding, px, 1.42, -1.06);
    // D-pillar swept
    addBox(root, 0.09, 0.64, 0.2, mats.paint, px, 1.41, -2.02, 0.22, 0, 0);
    // Tinted side windows
    addBox(root, 0.02, 0.56, 0.9, mats.glass, s * 0.8, 1.42, 0.4);
    addBox(root, 0.02, 0.56, 0.96, mats.glass, s * 0.8, 1.42, -0.56);
    addBox(root, 0.02, 0.5, 0.84, mats.glass, s * 0.8, 1.44, -1.54);
    // Executive chrome window beltline
    addBox(root, 0.025, 0.032, 3.06, mats.chrome, s * 0.835, 1.13, -0.52);
    // Side mirror
    addBox(root, 0.2, 0.11, 0.14, mats.paint, s * 0.96, 1.18, 0.62);
    addBox(root, 0.18, 0.025, 0.02, mats.chrome, s * 0.97, 1.2, 0.695);
    // Lower chrome side cladding strip
    addBox(root, 0.03, 0.04, 2.25, mats.chrome, s * 0.895, 0.42, 0.05);
    // Chrome door handles
    for (const hz of [0.1, -0.78]) {
      addBox(root, 0.04, 0.036, 0.17, mats.chrome, s * 0.9, 0.98, hz);
    }
    // Wheel well backing
    for (const wz of [frontZ, rearZ]) {
      addBox(root, 0.32, 0.46, 0.84, mats.cladding, s * 0.72, 0.56, wz);
    }
  }

  // Sculpted trapezoidal/hexagonal chrome-slat front grille
  addBox(root, 1.04, 0.44, 0.08, mats.cladding, 0, 0.68, 2.31);
  for (let i = 0; i < 4; i++) {
    const gy = 0.54 + i * 0.092;
    const gw = 0.88 + i * 0.04;
    addBox(root, gw, 0.028, 0.05, mats.chrome, 0, gy, 2.345);
  }
  // Chrome grille surround wings
  addBox(root, 1.1, 0.035, 0.05, mats.chrome, 0, 0.89, 2.34);

  // Sharp swept-back LED projector headlamps
  for (const s of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(s * 0.68, 0.88, 2.18);
    lamp.rotation.y = s * -0.28;
    addBox(lamp, 0.38, 0.13, 0.16, mats.headlightHousing, 0, 0, 0);
    addBox(lamp, 0.34, 0.03, 0.03, mats.headlight, 0, -0.04, 0.08);
    addCylinder(lamp, 0.038, 0.038, 0.04, 16, mats.headlight, s * 0.06, 0.01, 0.075, Math.PI / 2, 0, 0);
    addCylinder(lamp, 0.032, 0.032, 0.04, 16, mats.headlight, s * -0.06, 0.01, 0.075, Math.PI / 2, 0, 0);
    root.add(lamp);
    // Vertical fog light bezel
    addBox(root, 0.11, 0.19, 0.06, mats.cladding, s * 0.72, 0.52, 2.27);
    addCylinder(root, 0.038, 0.038, 0.04, 14, mats.headlight, s * 0.72, 0.49, 2.3, Math.PI / 2, 0, 0);
  }

  // Rear L-shaped LED taillights + chrome tailgate garnish
  addBox(root, 1.06, 0.055, 0.04, mats.chrome, 0, 1.02, -2.29);
  for (const s of [-1, 1]) {
    addBox(root, 0.34, 0.14, 0.08, mats.headlightHousing, s * 0.68, 1.02, -2.26);
    addBox(root, 0.3, 0.08, 0.03, mats.taillight, s * 0.68, 1.02, -2.3);
    addBox(root, 0.08, 0.22, 0.03, mats.taillight, s * 0.81, 0.94, -2.3);
  }

  // Rear bumper protector chrome strip
  addBox(root, 1.72, 0.14, 0.1, mats.cladding, 0, 0.38, -2.31);
  addBox(root, 1.12, 0.03, 0.04, mats.chrome, 0, 0.43, -2.36);

  // Subtle unused profile reference avoided
  void roofProfile;

  // 4 Executive multi-spoke turbine wheels resting at y = 0
  const positions = [
    [trackHalfX, wheelR, frontZ, true],
    [-trackHalfX, wheelR, frontZ, false],
    [trackHalfX, wheelR, rearZ, true],
    [-trackHalfX, wheelR, rearZ, false],
  ];
  for (const [wx, wy, wz, isLeft] of positions) {
    const w = buildWheel(mats, wheelR, wheelW, 7, isLeft);
    w.position.set(wx, wy, wz);
    root.add(w);
  }

  // 3-row plush executive lounge interior with 2nd-row captain seats & wood trim
  root.add(
    buildInterior(mats, {
      floorY: 0.46,
      dashZ: 0.68,
      dashY: 0.94,
      seatWidth: 0.47,
      frontSeatZ: 0.16,
      rearSeatZ: -0.78,
      thirdRowZ: -1.62,
      cabinWidth: 1.52,
      woodAccent: true,
    })
  );

  return root;
}

/**
 * 3) Executive Luxury Sedan Studio Model (for Mercedes E-Class / luxury sedan fleet slots)
 */
function buildLuxurySedan() {
  const root = new THREE.Group();
  root.name = 'LuxurySedanStudio';
  const mats = makeMaterials(0x1b2029, 0x101319, 0x6f5544, 0xf96302);

  const wheelR = 0.35;
  const wheelW = 0.24;
  const frontZ = 1.48;
  const rearZ = -1.46;
  const trackHalfX = 0.82;

  const lowerProfile = [
    [-2.28, 0.25],
    [2.26, 0.25],
    [2.4, 0.46],
    [2.32, 0.72],
    [1.62, 0.89],
    [0.88, 0.94],
    [-1.4, 0.98],
    [-2.26, 0.9],
    [-2.38, 0.56],
  ];
  root.add(extrudeSideProfile(lowerProfile, 1.84, 0.08, mats.paint));

  // Sleek fastback roof
  addBox(root, 1.44, 0.06, 1.58, mats.glass, 0, 1.38, -0.28);
  addBox(root, 1.52, 0.05, 0.22, mats.paint, 0, 1.37, 0.5);

  // Windshield & rear fastback glass
  addBox(root, 1.46, 0.68, 0.025, mats.glass, 0, 1.16, 0.84, -0.84, 0, 0);
  addBox(root, 1.42, 0.78, 0.025, mats.glass, 0, 1.17, -1.35, 0.96, 0, 0);

  for (const s of [-1, 1]) {
    addBox(root, 0.075, 0.7, 0.085, mats.paint, s * 0.74, 1.16, 0.84, -0.84, 0, 0);
    addBox(root, 0.055, 0.42, 0.1, mats.cladding, s * 0.76, 1.17, -0.15);
    addBox(root, 0.08, 0.74, 0.12, mats.paint, s * 0.74, 1.17, -1.35, 0.96, 0, 0);
    addBox(root, 0.02, 0.39, 1.8, mats.glass, s * 0.77, 1.17, -0.25);
    addBox(root, 0.025, 0.026, 2.2, mats.chrome, s * 0.83, 0.97, -0.26);
    addBox(root, 0.18, 0.09, 0.12, mats.paint, s * 0.96, 1.0, 0.52);
    for (const wz of [frontZ, rearZ]) {
      addBox(root, 0.32, 0.42, 0.84, mats.cladding, s * 0.74, 0.5, wz);
    }
  }

  // Front grille + chrome louvers
  addBox(root, 0.98, 0.34, 0.06, mats.darkMetal, 0, 0.55, 2.38);
  for (let i = 0; i < 5; i++) {
    addBox(root, 0.92, 0.02, 0.03, mats.chrome, 0, 0.43 + i * 0.06, 2.41);
  }
  // Sharp LED headlights & light-bar taillights
  for (const s of [-1, 1]) {
    addBox(root, 0.36, 0.075, 0.1, mats.headlight, s * 0.68, 0.72, 2.28, 0, s * -0.22, 0);
  }
  addBox(root, 1.56, 0.048, 0.04, mats.taillight, 0, 0.82, -2.35);

  const positions = [
    [trackHalfX, wheelR, frontZ, true],
    [-trackHalfX, wheelR, frontZ, false],
    [trackHalfX, wheelR, rearZ, true],
    [-trackHalfX, wheelR, rearZ, false],
  ];
  for (const [wx, wy, wz, isLeft] of positions) {
    const w = buildWheel(mats, wheelR, wheelW, 10, isLeft);
    w.position.set(wx, wy, wz);
    root.add(w);
  }

  root.add(
    buildInterior(mats, {
      floorY: 0.36,
      dashZ: 0.56,
      dashY: 0.78,
      seatWidth: 0.47,
      frontSeatZ: 0.08,
      rearSeatZ: -0.92,
      thirdRowZ: null,
      cabinWidth: 1.48,
      woodAccent: true,
    })
  );

  return root;
}

function exportGlb(object3D, filename) {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object3D,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error(`Expected binary ArrayBuffer for ${filename}`));
          return;
        }
        const outPath = path.join(OUT_DIR, filename);
        const buf = Buffer.from(result);
        fs.writeFileSync(outPath, buf);
        const magic = buf.subarray(0, 4).toString('ascii');
        console.log(`Generated ${outPath} (${(buf.length / 1024).toFixed(1)} KB, header="${magic}")`);
        resolve({ outPath, bytes: buf.length, magic });
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });
}

async function main() {
  const thar = buildMahindraTharRoxx();
  const innova = buildToyotaInnovaCrysta();
  const sedan = buildLuxurySedan();

  await exportGlb(thar, 'mahindra-thar-roxx.glb');
  await exportGlb(innova, 'toyota-innova-crysta.glb');
  await exportGlb(sedan, 'luxury-sedan-studio.glb');
}

main().catch((err) => {
  console.error('GLB generation failed:', err);
  process.exit(1);
});
