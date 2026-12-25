import * as THREE from "three";
import { ORNAMENT_STYLES, type LightPalette, type OrnamentStyleId } from "@/config/gift";

export interface ChristmasTreeController {
  group: THREE.Group;
  treeMeshes: THREE.Object3D[];
  starMesh: THREE.Object3D;
  addOrnamentAt: (
    worldPoint: THREE.Vector3,
    worldNormal: THREE.Vector3 | null,
    styleId: OrnamentStyleId,
  ) => THREE.Vector3;
  setLightsOn: (on: boolean) => void;
  setPalette: (palette: LightPalette) => void;
  triggerStarCascade: () => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
}

interface AnimatedOrnament {
  mesh: THREE.Group;
  age: number;
  baseRotZ: number;
  phase: number;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.04);
  shape.bezierCurveTo(0, 0.1, -0.09, 0.14, -0.11, 0.05);
  shape.bezierCurveTo(-0.13, -0.03, -0.04, -0.09, 0, -0.14);
  shape.bezierCurveTo(0.04, -0.09, 0.13, -0.03, 0.11, 0.05);
  shape.bezierCurveTo(0.09, 0.14, 0, 0.1, 0, 0.04);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  geo.center();
  return geo;
}

function createStarShapeGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: depth * 0.45,
    bevelThickness: depth * 0.45,
  });
  geo.center();
  return geo;
}

const sharedHeartGeo = createHeartGeometry();
const sharedMiniStarGeo = createStarShapeGeometry(0.125, 0.055, 0.03);
const sharedTopperStarGeo = createStarShapeGeometry(0.46, 0.2, 0.11);

function buildOrnamentMesh(styleId: OrnamentStyleId): THREE.Group {
  const style = ORNAMENT_STYLES.find((s) => s.id === styleId) ?? ORNAMENT_STYLES[0];
  const holder = new THREE.Group();

  const capMat = new THREE.MeshStandardMaterial({
    color: "#ffd97d",
    metalness: 0.85,
    roughness: 0.2,
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.045, 8), capMat);
  cap.position.y = 0.11;
  holder.add(cap);

  const mat = new THREE.MeshPhysicalMaterial({
    color: style.color,
    emissive: style.emissive,
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  let body: THREE.Mesh;
  if (styleId === "ruby") {
    body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 18), mat);
    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.122, 0.012, 8, 24),
      new THREE.MeshStandardMaterial({ color: "#ffe08a", emissive: "#c98b24", emissiveIntensity: 0.4 }),
    );
    goldBand.rotation.x = Math.PI / 2;
    holder.add(goldBand);
  } else if (styleId === "goldStar") {
    body = new THREE.Mesh(sharedMiniStarGeo, mat);
  } else if (styleId === "heart") {
    body = new THREE.Mesh(sharedHeartGeo, mat);
    body.scale.setScalar(1.08);
  } else if (styleId === "pearl") {
    body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 18), mat);
  } else {
    body = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat);
    body.scale.set(0.86, 1.32, 0.86);
  }

  holder.add(body);
  return holder;
}

export function createChristmasTree(initialPalette: LightPalette): ChristmasTreeController {
  const group = new THREE.Group();
  const treeMeshes: THREE.Object3D[] = [];

  // 1. Velvet Crimson Tree Skirt with Gold Trim & Trunk
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 2.1, 0.2, 28),
    new THREE.MeshStandardMaterial({
      color: "#a8132d",
      emissive: "#450612",
      emissiveIntensity: 0.28,
      roughness: 0.72,
    }),
  );
  skirt.position.y = 0.06;
  skirt.receiveShadow = true;
  group.add(skirt);

  const skirtRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.06, 0.055, 10, 36),
    new THREE.MeshStandardMaterial({ color: "#ffd97d", metalness: 0.6, roughness: 0.28 }),
  );
  skirtRim.rotation.x = Math.PI / 2;
  skirtRim.position.y = 0.04;
  group.add(skirtRim);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.38, 1.15, 12),
    new THREE.MeshStandardMaterial({ color: "#522e23", roughness: 0.88 }),
  );
  trunk.position.y = 0.56;
  trunk.castShadow = true;
  group.add(trunk);

  // 2. Sculpted Multi-Tier Classic Evergreen Pine Boughs with Snowy Frost Trim
  const tiers = [
    { y: 1.55, radius: 1.95, height: 1.65, color: "#124732" },
    { y: 2.45, radius: 1.62, height: 1.52, color: "#16543b" },
    { y: 3.3, radius: 1.32, height: 1.4, color: "#1c6246" },
    { y: 4.08, radius: 1.02, height: 1.25, color: "#227050" },
    { y: 4.76, radius: 0.72, height: 1.05, color: "#2a7e5b" },
    { y: 5.34, radius: 0.44, height: 0.85, color: "#348e68" },
  ];

  const snowTrimMat = new THREE.MeshStandardMaterial({
    color: "#fff6ef",
    emissive: "#4d232a",
    emissiveIntensity: 0.2,
    roughness: 0.55,
  });

  tiers.forEach((tier, idx) => {
    const geo = new THREE.ConeGeometry(tier.radius, tier.height, 18, 4);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const dist = Math.hypot(x, z);
      if (dist > 0.08) {
        const flute = 1 + Math.sin(angle * 9 + idx * 1.1) * 0.075;
        const droop = y < 0 ? -Math.abs(Math.sin(angle * 9 + idx)) * 0.07 : 0;
        pos.setXYZ(i, x * flute, y + droop, z * flute);
      }
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: tier.color,
      emissive: "#0c2419",
      emissiveIntensity: 0.25,
      roughness: 0.66,
      metalness: 0.08,
    });

    const bough = new THREE.Mesh(geo, mat);
    bough.position.y = tier.y;
    bough.rotation.y = idx * 0.42;
    bough.castShadow = true;
    bough.receiveShadow = true;
    bough.userData = { interactiveType: "tree" };
    group.add(bough);
    treeMeshes.push(bough);

    const snowRing = new THREE.Mesh(
      new THREE.TorusGeometry(tier.radius * 0.68, 0.06, 8, 22),
      snowTrimMat,
    );
    snowRing.rotation.x = Math.PI / 2;
    snowRing.position.y = tier.y - tier.height * 0.22;
    snowRing.scale.set(1, 1, 0.55);
    group.add(snowRing);
  });

  // 3. Spiraling Velvet Red Ribbon Garland & Warm Glowing Fairy Bulbs
  const bulbCount = 110;
  const bulbGeo = new THREE.SphereGeometry(0.056, 10, 10);
  const bulbs: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    phase: number;
    colorIndex: number;
  }> = [];

  const ribbonPoints: THREE.Vector3[] = [];
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const y = 0.92 + t * 4.65;
    const radius = THREE.MathUtils.lerp(1.94, 0.22, Math.pow(t, 0.94));
    const angle = t * Math.PI * 12.5;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    ribbonPoints.push(new THREE.Vector3(x * 0.97, y, z * 0.97));

    const colorHex = initialPalette.colors[i % initialPalette.colors.length];
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.set(x, y, z);
    group.add(bulb);
    bulbs.push({ mesh: bulb, mat, phase: i * 0.55, colorIndex: i % initialPalette.colors.length });
  }

  const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints);
  const ribbonMesh = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurve, 180, 0.032, 6, false),
    new THREE.MeshStandardMaterial({
      color: "#d91e3a",
      emissive: "#8a0e22",
      emissiveIntensity: 0.35,
      metalness: 0.25,
      roughness: 0.35,
    }),
  );
  group.add(ribbonMesh);

  // 4. Radiant Champagne-Gold Star Topper
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 6.0, 0);

  const starMat = new THREE.MeshStandardMaterial({
    color: initialPalette.starColor,
    emissive: initialPalette.starColor,
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.45,
  });
  const starBody = new THREE.Mesh(sharedTopperStarGeo, starMat);
  starBody.userData = { interactiveType: "star" };
  starGroup.add(starBody);

  const starRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.starColor,
    transparent: true,
    opacity: 0.52,
  });
  const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.015, 8, 36), starRingMat);
  starRing.rotation.x = Math.PI * 0.36;
  starGroup.add(starRing);

  const starLight = new THREE.PointLight(initialPalette.starColor, 4.4, 11, 1.7);
  starLight.position.set(0, 0.1, 0);
  starGroup.add(starLight);
  group.add(starGroup);

  // 5. Starter Festive Ornaments
  const starterGroup = new THREE.Group();
  const userOrnamentsGroup = new THREE.Group();
  group.add(starterGroup);
  group.add(userOrnamentsGroup);

  const animatedOrnaments: AnimatedOrnament[] = [];
  const styleCycle: OrnamentStyleId[] = ["ruby", "goldStar", "heart", "pearl", "candy"];

  for (let i = 0; i < 18; i++) {
    const t = 0.08 + (i / 18) * 0.78;
    const y = 1.05 + t * 4.2;
    const r = THREE.MathUtils.lerp(1.86, 0.42, t);
    const angle = i * 2.39996;
    const orn = buildOrnamentMesh(styleCycle[i % styleCycle.length]);
    orn.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    orn.lookAt(Math.cos(angle) * (r + 1), y, Math.sin(angle) * (r + 1));
    starterGroup.add(orn);
    animatedOrnaments.push({ mesh: orn, age: 1.5, baseRotZ: 0, phase: i * 0.7 });
  }

  let lightsOn = true;
  let currentPalette = initialPalette;
  let starCascadeTimer = 0;

  return {
    group,
    treeMeshes,
    starMesh: starBody,
    addOrnamentAt(worldPos, worldNormal, styleId) {
      const localPos = group.worldToLocal(worldPos.clone());
      if (worldNormal) {
        localPos.addScaledVector(worldNormal.clone().normalize(), 0.075);
      } else {
        const radial = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
        localPos.addScaledVector(radial, 0.08);
      }

      const orn = buildOrnamentMesh(styleId);
      orn.position.copy(localPos);
      orn.lookAt(localPos.x * 2, localPos.y, localPos.z * 2);
      orn.scale.setScalar(0.01);
      userOrnamentsGroup.add(orn);

      animatedOrnaments.push({
        mesh: orn,
        age: 0,
        baseRotZ: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
      });

      return group.localToWorld(localPos.clone());
    },
    setLightsOn(on) {
      lightsOn = on;
    },
    setPalette(palette) {
      currentPalette = palette;
      starMat.color.set(palette.starColor);
      starMat.emissive.set(palette.starColor);
      starRingMat.color.set(palette.starColor);
      starLight.color.set(palette.starColor);
      bulbs.forEach((b) => {
        const col = palette.colors[b.colorIndex % palette.colors.length];
        b.mat.color.set(col);
        b.mat.emissive.set(col);
      });
    },
    triggerStarCascade() {
      starCascadeTimer = 3.0;
    },
    update(elapsed, delta, reducedMotion) {
      if (starCascadeTimer > 0) {
        starCascadeTimer = Math.max(0, starCascadeTimer - delta);
      }

      const cascadeBoost = starCascadeTimer > 0 ? Math.sin(starCascadeTimer * Math.PI * 0.33) * 1.4 : 0;

      for (const b of bulbs) {
        if (!lightsOn) {
          b.mat.emissiveIntensity = THREE.MathUtils.lerp(b.mat.emissiveIntensity, 0.08, Math.min(1, delta * 8));
        } else {
          const speed = currentPalette.id === "peppermint" ? 4.0 : 2.1;
          const wave = reducedMotion ? 0.85 : 0.65 + 0.55 * Math.sin(elapsed * speed + b.phase);
          const cascadeWave =
            starCascadeTimer > 0
              ? Math.max(0, Math.sin(elapsed * 8 - b.mesh.position.y * 1.5)) * 1.6
              : 0;
          b.mat.emissiveIntensity = 1.25 * wave + cascadeWave + 0.55;
        }
      }

      if (!reducedMotion) {
        starBody.rotation.y = elapsed * (0.75 + cascadeBoost * 2.2);
        starRing.rotation.z = elapsed * 1.1;
        starRing.rotation.y = -elapsed * 0.55;
      }
      starMat.emissiveIntensity = (lightsOn ? 2.15 : 0.95) + cascadeBoost * 1.8;
      starLight.intensity = (lightsOn ? 4.0 : 1.3) + cascadeBoost * 3.5;

      for (const item of animatedOrnaments) {
        if (item.age < 1.0) {
          item.age = Math.min(1.0, item.age + delta * 3.2);
          const t = item.age;
          const overshoot = 1 + Math.sin(t * Math.PI) * 0.24 * (1 - t);
          const scale =
            Math.min(1.18, t < 0.7 ? (t / 0.7) * 1.14 : THREE.MathUtils.lerp(1.14, 1.0, (t - 0.7) / 0.3)) *
            overshoot;
          item.mesh.scale.setScalar(reducedMotion ? 1 : Math.max(0.01, scale));
        }
        if (!reducedMotion) {
          item.mesh.rotation.z = item.baseRotZ + Math.sin(elapsed * 1.6 + item.phase) * 0.045;
        }
      }
    },
  };
}
