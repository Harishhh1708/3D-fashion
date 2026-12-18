import * as THREE from 'three';
import {
  BodyMeasurements,
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
} from '../types/atelier';
import { createFabricMaterial } from './proceduralTextures';

export interface BuiltGarmentRig {
  root: THREE.Group;
  mannequinGroup: THREE.Group;
  garmentZones: Record<GarmentZone, THREE.Group>;
  interactableMeshes: THREE.Mesh[];
  dispose: () => void;
}

function chestScale(m: BodyMeasurements): number {
  return m.chestCm / 90;
}
function waistScale(m: BodyMeasurements): number {
  return m.waistCm / 68;
}
function hipScale(m: BodyMeasurements): number {
  return m.hipCm / 96;
}

/**
 * Builds an articulated, sculpted couture dress-form mannequin and
 * layered multi-part 3D garment group grounded cleanly on y = 0.
 */
export function buildAtelierMannequinAndGarment(
  design: GarmentDesignState,
  fabricMap: Record<string, FabricSpec>,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  selectedZone: GarmentZone | null,
): BuiltGarmentRig {
  const root = new THREE.Group();
  const mannequinGroup = new THREE.Group();
  const interactableMeshes: THREE.Mesh[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  const m = design.measurements;
  const c = design.construction;
  const cs = chestScale(m);
  const ws = waistScale(m);
  const hs = hipScale(m);
  const torsoStretch = m.torsoHeightCm / 43;

  // --- Shared Mannequin Materials (varied roughness >= 0.25 across parts) ---
  const matteFormMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x202633,
      roughness: 0.72,
      metalness: 0.12,
    }),
  );
  const brushedTitaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8c4d4,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.8,
    }),
  );
  const goldAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd99b26,
      roughness: 0.24,
      metalness: 0.9,
      clearcoat: 0.4,
    }),
  );
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141822,
      roughness: 0.55,
      metalness: 0.35,
    }),
  );
  const emissiveRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );

  // --- 1. Architectural Runway Pedestal (bottom at y = 0) ---
  const plinthBaseGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.08, 48));
  const plinthBase = new THREE.Mesh(plinthBaseGeo, plinthMat);
  plinthBase.position.y = 0.04;
  plinthBase.receiveShadow = true;
  mannequinGroup.add(plinthBase);

  const plinthRingGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.008, 12, 64));
  const plinthRing = new THREE.Mesh(plinthRingGeo, emissiveRingMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.082;
  mannequinGroup.add(plinthRing);

  // Center brushed titanium stand pole
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.94, 24));
  const pole = new THREE.Mesh(poleGeo, brushedTitaniumMat);
  pole.position.y = 0.52;
  pole.castShadow = true;
  mannequinGroup.add(pole);

  // --- 2. Sculpted Anatomical Dress Form Torso (LatheGeometry) ---
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.86),
    new THREE.Vector2(0.14 * hs, 0.88),
    new THREE.Vector2(0.175 * hs, 0.96),
    new THREE.Vector2(0.145 * ws, 1.07),
    new THREE.Vector2(0.118 * ws, 1.15),
    new THREE.Vector2(0.155 * cs, 1.28),
    new THREE.Vector2(0.168 * cs, 1.36),
    new THREE.Vector2(0.14 * cs, 1.44),
    new THREE.Vector2(0.052, 1.49),
    new THREE.Vector2(0.048, 1.56),
    new THREE.Vector2(0.0, 1.565),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPts, 40));
  torsoGeo.scale(1.08, 1, 0.78);
  const torsoMesh = new THREE.Mesh(torsoGeo, matteFormMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  mannequinGroup.add(torsoMesh);

  // Brushed gold waist gauge ring
  const waistRingGeo = trackGeo(new THREE.TorusGeometry(0.123 * ws, 0.004, 10, 48));
  const waistRing = new THREE.Mesh(waistRingGeo, goldAccentMat);
  waistRing.rotation.x = Math.PI / 2;
  waistRing.scale.set(1.08, 0.79, 1);
  waistRing.position.y = 1.15;
  mannequinGroup.add(waistRing);

  // Neck finial & sculpted abstract head
  const neckCollarGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.06, 0.035, 32));
  const neckCollar = new THREE.Mesh(neckCollarGeo, goldAccentMat);
  neckCollar.position.y = 1.55;
  mannequinGroup.add(neckCollar);

  const headPts: THREE.Vector2[] = [
    new THREE.Vector2(0.04, 1.57),
    new THREE.Vector2(0.072, 1.62),
    new THREE.Vector2(0.082, 1.69),
    new THREE.Vector2(0.074, 1.76),
    new THREE.Vector2(0.042, 1.81),
    new THREE.Vector2(0.0, 1.825),
  ];
  const headGeo = trackGeo(new THREE.LatheGeometry(headPts, 32));
  headGeo.scale(0.9, 1, 1.04);
  const headMesh = new THREE.Mesh(headGeo, matteFormMat);
  headMesh.castShadow = true;
  mannequinGroup.add(headMesh);

  // Articulated shoulders, arms, and sculpted legs
  const shoulderX = 0.195 * cs;
  const shoulderY = 1.41;
  const jointGeo = trackGeo(new THREE.SphereGeometry(0.036, 18, 18));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.27, 20));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.018, 0.26, 20));
  const legUpperGeo = trackGeo(new THREE.CylinderGeometry(0.058 * hs, 0.042 * hs, 0.41, 22));
  const legLowerGeo = trackGeo(new THREE.CylinderGeometry(0.04 * hs, 0.026 * hs, 0.4, 22));

  [-1, 1].forEach((side) => {
    // Shoulder joint
    const sJoint = new THREE.Mesh(jointGeo, brushedTitaniumMat);
    sJoint.position.set(side * shoulderX, shoulderY, 0);
    mannequinGroup.add(sJoint);

    // Upper arm
    const uArm = new THREE.Mesh(upperArmGeo, matteFormMat);
    uArm.position.set(side * (shoulderX + 0.035), shoulderY - 0.135, 0);
    uArm.rotation.z = side * 0.18;
    uArm.castShadow = true;
    mannequinGroup.add(uArm);

    // Elbow joint
    const eJoint = new THREE.Mesh(jointGeo, brushedTitaniumMat);
    eJoint.scale.setScalar(0.75);
    eJoint.position.set(side * (shoulderX + 0.062), shoulderY - 0.27, 0.01);
    mannequinGroup.add(eJoint);

    // Forearm
    const fArm = new THREE.Mesh(forearmGeo, matteFormMat);
    fArm.position.set(side * (shoulderX + 0.075), shoulderY - 0.4, 0.045);
    fArm.rotation.z = side * 0.08;
    fArm.rotation.x = -0.24;
    fArm.castShadow = true;
    mannequinGroup.add(fArm);

    // Legs grounded to pedestal top (y = 0.08)
    const uLeg = new THREE.Mesh(legUpperGeo, matteFormMat);
    uLeg.position.set(side * 0.092 * hs, 0.68, 0);
    uLeg.castShadow = true;
    mannequinGroup.add(uLeg);

    const kJoint = new THREE.Mesh(jointGeo, brushedTitaniumMat);
    kJoint.scale.setScalar(0.85);
    kJoint.position.set(side * 0.092 * hs, 0.475, 0.01);
    mannequinGroup.add(kJoint);

    const lLeg = new THREE.Mesh(legLowerGeo, matteFormMat);
    lLeg.position.set(side * 0.088 * hs, 0.28, 0);
    lLeg.castShadow = true;
    mannequinGroup.add(lLeg);
  });

  root.add(mannequinGroup);

  // --- 3. Modular Layered 3D Garment Construction ---
  const garmentZones: Record<GarmentZone, THREE.Group> = {
    bodice: new THREE.Group(),
    sleeves: new THREE.Group(),
    skirt: new THREE.Group(),
    collar: new THREE.Group(),
    trim: new THREE.Group(),
  };

  const makeZoneMaterial = (zone: GarmentZone) => {
    const fabId = design.zoneFabrics[zone];
    const fab = fabricMap[fabId] ?? Object.values(fabricMap)[0];
    const mat = trackMat(createFabricMaterial(fab, maxAnisotropy, isSoftwareGl));
    if (selectedZone === zone) {
      mat.emissive = new THREE.Color(0x06b6d4);
      mat.emissiveIntensity = 0.14;
    }
    return mat;
  };

  const registerZoneMesh = (mesh: THREE.Mesh, zone: GarmentZone) => {
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = true;
    mesh.userData.zone = zone;
    mesh.layers.enable(1);
    interactableMeshes.push(mesh);
    garmentZones[zone].add(mesh);
  };

  // === ZONE A: BODICE ===
  {
    const bodiceMat = makeZoneMaterial('bodice');
    const pad = 0.014;
    const topY = c.bodice === 'corset' ? 1.37 : 1.445;
    const bottomY = 1.13;
    const bodicePts: THREE.Vector2[] = [
      new THREE.Vector2(0.128 * ws + pad, bottomY),
      new THREE.Vector2(0.124 * ws + pad, 1.16),
      new THREE.Vector2(0.162 * cs + pad, 1.28),
      new THREE.Vector2(0.175 * cs + pad, 1.35),
      new THREE.Vector2(0.148 * cs + pad, topY),
    ];

    const bodiceGeo = trackGeo(new THREE.LatheGeometry(bodicePts, 44));
    bodiceGeo.scale(1.1, 1, 0.81);
    // Parametric vertex sculpt for pleats, panel divisions, and asymmetric wrap
    const pos = bodiceGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const normY = (y - bottomY) / (topY - bottomY);

      if (c.bodice === 'pleated-tunic') {
        const pleatWave = Math.sin(angle * Math.max(8, c.pleatCount)) * 0.008;
        pos.setX(i, x * (1 + pleatWave));
        pos.setZ(i, z * (1 + pleatWave));
      } else if (c.bodice === 'armored-plastron') {
        // Faceted chest armor ridges
        const ridge = Math.abs(Math.sin(angle * (c.panelDivisions * 0.5))) * 0.011;
        pos.setZ(i, z + (z > 0 ? ridge * normY : 0));
      } else if (c.bodice === 'asymmetric-wrap') {
        if (z > 0 && x > -0.02) {
          pos.setZ(i, z + 0.012 * (0.5 + c.asymmetry * 0.5) * (1 - normY * 0.4));
        }
      }
    }
    bodiceGeo.computeVertexNormals();
    const bodiceMesh = new THREE.Mesh(bodiceGeo, bodiceMat);
    registerZoneMesh(bodiceMesh, 'bodice');

    // Structured sculptural shoulder lapels / plastron wings for complex silhouette
    if (c.bodice === 'armored-plastron' || c.bodice === 'tailored-jacket') {
      const lapelShape = new THREE.Shape();
      lapelShape.moveTo(0, 0);
      lapelShape.lineTo(0.068, 0.16);
      lapelShape.lineTo(0.115, 0.21);
      lapelShape.lineTo(0.035, 0.22);
      lapelShape.lineTo(-0.005, 0.03);
      lapelShape.closePath();

      const lapelGeo = trackGeo(
        new THREE.ExtrudeGeometry(lapelShape, {
          depth: 0.01,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 2,
        }),
      );

      [-1, 1].forEach((side) => {
        if (c.asymmetry > 0.6 && side === -1) return;
        const lapel = new THREE.Mesh(lapelGeo, bodiceMat);
        lapel.position.set(side * 0.025, 1.22, 0.148 * cs);
        lapel.scale.x = side;
        lapel.rotation.y = side * -0.22;
        lapel.rotation.x = -0.18;
        registerZoneMesh(lapel, 'bodice');
      });
    }

    // 3D seam piping ribs along princess seams
    if (c.seamPiping) {
      const pipingMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(c.pipingColor),
          roughness: 0.25,
          metalness: 0.65,
          clearcoat: 0.5,
        }),
      );
      const ribCount = Math.min(6, Math.max(2, Math.round(c.panelDivisions / 2)));
      for (let r = 0; r < ribCount; r++) {
        const theta = ((r / Math.max(1, ribCount - 1)) * Math.PI * 0.72) + Math.PI * 0.14;
        const curvePts = [
          new THREE.Vector3(Math.cos(theta) * (0.128 * ws + 0.016) * 1.1, 1.14, Math.sin(theta) * (0.128 * ws + 0.016) * 0.82),
          new THREE.Vector3(Math.cos(theta) * (0.168 * cs + 0.018) * 1.1, 1.31, Math.sin(theta) * (0.168 * cs + 0.018) * 0.82),
          new THREE.Vector3(Math.cos(theta) * (0.15 * cs + 0.016) * 1.1, 1.42, Math.sin(theta) * (0.15 * cs + 0.016) * 0.82),
        ];
        const curve = new THREE.CatmullRomCurve3(curvePts);
        const ribGeo = trackGeo(new THREE.TubeGeometry(curve, 16, 0.004, 8, false));
        const ribMesh = new THREE.Mesh(ribGeo, pipingMat);
        registerZoneMesh(ribMesh, 'bodice');
      }
    }
  }

  // === ZONE B: SLEEVES ===
  if (c.sleeves !== 'sleeveless') {
    const sleeveMat = makeZoneMaterial('sleeves');
    const lenRatio = m.sleeveLengthCm / 61;

    [-1, 1].forEach((side) => {
      const armCurvePts = [
        new THREE.Vector3(side * (shoulderX - 0.01), shoulderY + 0.02, 0),
        new THREE.Vector3(side * (shoulderX + 0.045), shoulderY - 0.14 * lenRatio, 0.005),
        new THREE.Vector3(side * (shoulderX + 0.068), shoulderY - 0.28 * lenRatio, 0.02),
        new THREE.Vector3(side * (shoulderX + 0.082), shoulderY - 0.46 * lenRatio, 0.06),
      ];
      const armCurve = new THREE.CatmullRomCurve3(armCurvePts);

      if (c.sleeves === 'sculpted-bell' || c.sleeves === 'fitted-long') {
        const segs = 24;
        const radSegs = 24;
        const sleeveGeo = trackGeo(new THREE.TubeGeometry(armCurve, segs, 0.048, radSegs, false));
        const pos = sleeveGeo.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          const ringIdx = Math.floor(i / (radSegs + 1));
          const t = ringIdx / segs;
          const centerPt = armCurve.getPointAt(Math.min(1, t));
          const offset = v.clone().sub(centerPt);
          const radiusScale =
            c.sleeves === 'sculpted-bell'
              ? 0.95 + Math.pow(t, 2.2) * 1.45
              : 1.0 - t * 0.28;
          v.copy(centerPt).addScaledVector(offset, radiusScale);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        sleeveGeo.computeVertexNormals();
        const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
        registerZoneMesh(sleeveMesh, 'sleeves');
      } else if (c.sleeves === 'pagoda-shoulder') {
        // Sculpted pagoda wing shoulder + fitted sleeve
        const mainSleeveGeo = trackGeo(new THREE.TubeGeometry(armCurve, 22, 0.043, 20, false));
        registerZoneMesh(new THREE.Mesh(mainSleeveGeo, sleeveMat), 'sleeves');

        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.lineTo(0.11, 0.045);
        wingShape.lineTo(0.08, -0.09);
        wingShape.lineTo(-0.02, -0.05);
        wingShape.closePath();

        const wingGeo = trackGeo(
          new THREE.ExtrudeGeometry(wingShape, {
            depth: 0.09,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.012,
            bevelSegments: 3,
          }),
        );
        wingGeo.translate(0, 0, -0.045);
        const wing = new THREE.Mesh(wingGeo, sleeveMat);
        wing.position.set(side * (shoulderX - 0.02), shoulderY + 0.01, 0);
        wing.scale.x = side;
        wing.rotation.z = side * 0.14;
        registerZoneMesh(wing, 'sleeves');
      } else if (c.sleeves === 'exoskeleton-puff') {
        // 3 articulated bulbous armor/puff segments along arm
        [0.14, 0.44, 0.76].forEach((t, idx) => {
          const pt = armCurve.getPointAt(t);
          const radius = idx === 0 ? 0.072 : idx === 1 ? 0.064 : 0.046;
          const puffGeo = trackGeo(new THREE.SphereGeometry(radius, 22, 16));
          puffGeo.scale(1.05, 1.35, 1.05);
          const puff = new THREE.Mesh(puffGeo, sleeveMat);
          puff.position.copy(pt);
          puff.rotation.z = side * 0.16;
          registerZoneMesh(puff, 'sleeves');
        });
      }
    });
  }

  // === ZONE C: SKIRT / TROUSER LOWER ===
  {
    const skirtMat = makeZoneMaterial('skirt');
    const hemRatio = THREE.MathUtils.clamp(m.hemLengthCm / 108, 0.42, 1.15);
    const skirtTopY = 1.14;
    const skirtBottomY = Math.max(0.11, skirtTopY - 0.96 * hemRatio);

    if (c.skirt === 'tailored-trouser') {
      // Sculpted high-waist belt band + dual tailored trouser legs
      const pelvisGeo = trackGeo(
        new THREE.CylinderGeometry(0.135 * ws, 0.185 * hs, 0.24, 32),
      );
      pelvisGeo.scale(1.1, 1, 0.8);
      const pelvis = new THREE.Mesh(pelvisGeo, skirtMat);
      pelvis.position.y = 1.02;
      registerZoneMesh(pelvis, 'skirt');

      const legLen = Math.max(0.35, 0.82 * hemRatio);
      const ankleR = 0.062 + c.flareRatio * 0.055;
      const legGeo = trackGeo(
        new THREE.CylinderGeometry(0.088 * hs, ankleR, legLen, 28, 8, false),
      );
      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(legGeo, skirtMat);
        leg.position.set(side * 0.095 * hs, 0.92 - legLen / 2, 0);
        registerZoneMesh(leg, 'skirt');
      });
    } else {
      // Parametric pleated / asymmetric / layered gown & skirt
      const radialSegs = Math.max(48, c.pleatCount * 4);
      const heightSegs = 24;
      const skirtGeo = trackGeo(
        new THREE.CylinderGeometry(
          0.132 * ws,
          0.18 * hs + c.flareRatio * 0.34,
          skirtTopY - skirtBottomY,
          radialSegs,
          heightSegs,
          true,
        ),
      );
      skirtGeo.translate(0, (skirtTopY + skirtBottomY) / 2, 0);
      skirtGeo.scale(1.1, 1, 0.84);

      const pos = skirtGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        let y = pos.getY(i);
        const z = pos.getZ(i);
        const t = 1 - (y - skirtBottomY) / (skirtTopY - skirtBottomY); // 0 top, 1 hem
        const angle = Math.atan2(z, x);

        // Crisp knife pleats radiating from waist to hem
        const pleatAmp = c.pleatCount > 0 ? (0.008 + t * 0.024) : 0;
        const pleatOffset =
          c.pleatCount > 0 ? Math.sin(angle * c.pleatCount) * pleatAmp : 0;

        // Asymmetric diagonal cascade hem
        let asymLift = 0;
        if (c.skirt === 'asymmetric-drape') {
          asymLift = Math.sin(angle + 0.6) * (0.24 * (0.4 + c.asymmetry * 0.6)) * t;
        } else if (c.asymmetry > 0.15) {
          asymLift = Math.sin(angle) * (0.12 * c.asymmetry) * t;
        }

        const r = Math.hypot(x, z);
        if (r > 0.001) {
          const factor = (r + pleatOffset) / r;
          pos.setX(i, x * factor);
          pos.setZ(i, z * factor);
        }
        y = Math.max(0.1, y + asymLift);
        pos.setY(i, y);
      }
      skirtGeo.computeVertexNormals();
      const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
      registerZoneMesh(skirtMesh, 'skirt');

      // Second architectural peplum tier if layered-peplum
      if (c.skirt === 'layered-peplum') {
        const peplumGeo = trackGeo(
          new THREE.CylinderGeometry(
            0.136 * ws,
            0.22 * hs + c.flareRatio * 0.14,
            0.28,
            radialSegs,
            8,
            true,
          ),
        );
        peplumGeo.scale(1.12, 1, 0.88);
        const pPos = peplumGeo.attributes.position;
        for (let i = 0; i < pPos.count; i++) {
          const px = pPos.getX(i);
          const py = pPos.getY(i);
          const pz = pPos.getZ(i);
          const ang = Math.atan2(pz, px);
          const wave = Math.sin(ang * Math.max(6, c.pleatCount * 0.75)) * 0.018 * (0.14 - py);
          const r = Math.hypot(px, pz);
          if (r > 0.001) {
            pPos.setX(i, px * ((r + wave) / r));
            pPos.setZ(i, pz * ((r + wave) / r));
          }
        }
        peplumGeo.computeVertexNormals();
        const peplum = new THREE.Mesh(peplumGeo, skirtMat);
        peplum.position.y = 1.02;
        registerZoneMesh(peplum, 'skirt');
      }
    }
  }

  // === ZONE D: COLLAR / NECKLINE ===
  {
    const collarMat = makeZoneMaterial('collar');
    if (c.collar === 'mandarin') {
      const colGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.075, 36, 1, true));
      const col = new THREE.Mesh(colGeo, collarMat);
      col.position.y = 1.505;
      registerZoneMesh(col, 'collar');
    } else if (c.collar === 'wing-lapel') {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.055, -0.01);
      wingShape.quadraticCurveTo(0.12, 0.04, 0.165, 0.11);
      wingShape.quadraticCurveTo(0.18, 0.04, 0.145, -0.02);
      wingShape.lineTo(0.065, -0.055);
      wingShape.closePath();

      const wingGeo = trackGeo(
        new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.01,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 2,
        }),
      );
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(wingGeo, collarMat);
        wing.position.set(0, 1.455, 0.045);
        wing.scale.x = side;
        wing.rotation.y = side * -0.48;
        wing.rotation.x = 0.12;
        registerZoneMesh(wing, 'collar');
      });
    } else if (c.collar === 'sculpted-cowl') {
      const cowlGeo = trackGeo(new THREE.TorusGeometry(0.135 * cs, 0.038, 16, 40));
      cowlGeo.scale(1.1, 0.72, 1.1);
      const cowl = new THREE.Mesh(cowlGeo, collarMat);
      cowl.rotation.x = Math.PI / 2 + 0.28;
      cowl.position.set(0, 1.43, 0.02);
      registerZoneMesh(cowl, 'collar');
    } else if (c.collar === 'off-shoulder-frame') {
      const haloGeo = trackGeo(new THREE.TorusGeometry(0.21 * cs, 0.028, 14, 48));
      haloGeo.scale(1.18, 0.75, 1.0);
      const halo = new THREE.Mesh(haloGeo, collarMat);
      halo.rotation.x = Math.PI / 2 + 0.12;
      halo.position.set(0, 1.38, 0);
      registerZoneMesh(halo, 'collar');
    } else if (c.collar === 'hooded-mantle') {
      const mantlePts: THREE.Vector2[] = [
        new THREE.Vector2(0.18 * cs, 1.4),
        new THREE.Vector2(0.16 * cs, 1.5),
        new THREE.Vector2(0.135, 1.65),
        new THREE.Vector2(0.11, 1.82),
        new THREE.Vector2(0.02, 1.86),
      ];
      const hoodGeo = trackGeo(
        new THREE.LatheGeometry(mantlePts, 32, Math.PI * 0.45, Math.PI * 1.1),
      );
      const hood = new THREE.Mesh(hoodGeo, collarMat);
      hood.rotation.y = Math.PI;
      registerZoneMesh(hood, 'collar');
    }
  }

  // === ZONE E: HARNESS / TRIM HARDWARE ===
  if (c.harness !== 'none') {
    const trimMat = makeZoneMaterial('trim');
    if (c.harness === 'obi-belt') {
      const obiGeo = trackGeo(
        new THREE.CylinderGeometry(0.138 * ws, 0.145 * ws, 0.12, 40, 1, false),
      );
      obiGeo.scale(1.12, 1, 0.84);
      const obi = new THREE.Mesh(obiGeo, trimMat);
      obi.position.y = 1.15;
      registerZoneMesh(obi, 'trim');

      // Sculpted obi buckle plate
      const buckleGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.085, 0.018));
      const buckle = new THREE.Mesh(buckleGeo, goldAccentMat);
      buckle.position.set(0, 1.15, 0.122 * ws);
      registerZoneMesh(buckle, 'trim');
    } else if (c.harness === 'kinetic-corset-harness') {
      const waistBeltGeo = trackGeo(new THREE.TorusGeometry(0.134 * ws, 0.014, 12, 44));
      waistBeltGeo.scale(1.12, 0.84, 1);
      const belt = new THREE.Mesh(waistBeltGeo, trimMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 1.15;
      registerZoneMesh(belt, 'trim');

      [-1, 1].forEach((side) => {
        const strapPts = [
          new THREE.Vector3(side * 0.08 * ws, 1.15, 0.115 * ws),
          new THREE.Vector3(side * 0.11 * cs, 1.33, 0.125 * cs),
          new THREE.Vector3(side * 0.1 * cs, 1.46, 0.0),
          new THREE.Vector3(side * 0.07 * cs, 1.33, -0.115 * cs),
          new THREE.Vector3(side * 0.06 * ws, 1.15, -0.105 * ws),
        ];
        const strapCurve = new THREE.CatmullRomCurve3(strapPts);
        const strapGeo = trackGeo(new THREE.TubeGeometry(strapCurve, 28, 0.012, 8, false));
        registerZoneMesh(new THREE.Mesh(strapGeo, trimMat), 'trim');
      });
    } else if (c.harness === 'spine-straps') {
      for (let s = 0; s < 5; s++) {
        const y = 1.14 + s * 0.065;
        const finGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.04, 0.045));
        const fin = new THREE.Mesh(finGeo, trimMat);
        fin.position.set(0, y, -0.115 * cs);
        fin.rotation.x = -0.25;
        registerZoneMesh(fin, 'trim');
      }
    }
  }

  Object.values(garmentZones).forEach((zGroup) => root.add(zGroup));

  return {
    root,
    mannequinGroup,
    garmentZones,
    interactableMeshes,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}

export function applyExplodedOffsets(
  zones: Record<GarmentZone, THREE.Group>,
  amount: number,
  torsoStretch: number,
): void {
  // Smooth radial/vertical separation so user can inspect multi-layer construction
  zones.bodice.position.set(0, amount * 0.04, amount * 0.08);
  zones.collar.position.set(0, amount * 0.24 * torsoStretch, 0);
  zones.sleeves.position.set(0, amount * 0.06, -amount * 0.04);
  zones.sleeves.scale.set(1 + amount * 0.28, 1, 1);
  zones.skirt.position.set(0, -amount * 0.16, 0);
  zones.trim.position.set(0, amount * 0.03, amount * 0.24);
}
