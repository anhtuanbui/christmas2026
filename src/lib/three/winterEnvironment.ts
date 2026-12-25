import * as THREE from "three";

export type SnowIntensity = "gentle" | "blizzard" | "calm";

export type PropHoverType = "lantern" | "card" | "musicbox" | "snowglobe" | null;

export interface WinterEnvironmentController {
  group: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  getPropWorldPos: (type: "lantern" | "card" | "musicbox" | "snowglobe") => THREE.Vector3;
  setHoveredProp: (type: PropHoverType) => void;
  setLightsOn: (on: boolean) => void;
  setMusicPlaying: (playing: boolean) => void;
  update: (elapsed: number, delta: number, snowIntensity: SnowIntensity, reducedMotion: boolean) => void;
}

function createSoftCircleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255, 252, 245, 1)");
    grad.addColorStop(0.45, "rgba(255, 232, 214, 0.8)");
    grad.addColorStop(1, "rgba(255, 200, 190, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

function createBackgroundPine(scale: number): THREE.Group {
  const pine = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 0.85 * scale, 7),
    new THREE.MeshStandardMaterial({ color: "#4a2c24", roughness: 0.9 }),
  );
  trunk.position.y = 0.42 * scale;
  pine.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: "#15402d",
    roughness: 0.8,
    metalness: 0.05,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: "#fff4eb",
    emissive: "#421d26",
    emissiveIntensity: 0.2,
    roughness: 0.58,
  });

  const tiers = [
    { y: 1.2, r: 1.05, h: 1.5 },
    { y: 2.0, r: 0.82, h: 1.35 },
    { y: 2.75, r: 0.56, h: 1.15 },
  ];

  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r * scale, t.h * scale, 8), foliageMat);
    cone.position.y = t.y * scale;
    cone.castShadow = true;
    cone.receiveShadow = true;
    pine.add(cone);

    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(t.r * 0.74 * scale, t.h * 0.45 * scale, 8),
      snowCapMat,
    );
    snowCap.position.y = (t.y + t.h * 0.29) * scale;
    pine.add(snowCap);
  }

  return pine;
}

function createCandyCane(scale = 1): THREE.Group {
  const cane = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: "#d91e3a", roughness: 0.28, metalness: 0.1 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#fff6ee", roughness: 0.35 });

  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * scale, 0.055 * scale, 0.16 * scale, 10),
      i % 2 === 0 ? redMat : whiteMat,
    );
    seg.position.y = (0.08 + i * 0.16) * scale;
    cane.add(seg);
  }

  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.16 * scale, 0.055 * scale, 10, 18, Math.PI),
    redMat,
  );
  hook.position.set(0.16 * scale, 0.96 * scale, 0);
  cane.add(hook);

  return cane;
}

export function createWinterEnvironment(): WinterEnvironmentController {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];

  const tagMesh = (obj: THREE.Object3D, interactiveType: "lantern" | "card" | "musicbox" | "snowglobe") => {
    obj.userData = { interactiveType };
    interactiveMeshes.push(obj);
  };

  // 1. Sculpted Snowy Terrain
  const terrainGeo = new THREE.PlaneGeometry(58, 58, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);

    let y = 0;
    if (dist > 6.0) {
      const hillFactor = Math.min(1, (dist - 6.0) / 14);
      const ridge =
        Math.sin(x * 0.22) * Math.cos(z * 0.2) * 1.4 +
        Math.sin((x + z) * 0.13) * 0.8 +
        hillFactor * hillFactor * 2.3;
      y = Math.max(-0.06, ridge * hillFactor);
    } else {
      y = Math.exp(-dist * dist * 0.15) * 0.14;
    }

    posAttr.setY(i, y);
  }
  terrainGeo.computeVertexNormals();

  const snowMat = new THREE.MeshStandardMaterial({
    color: "#f7ece6",
    emissive: "#3b1721",
    emissiveIntensity: 0.24,
    roughness: 0.72,
    metalness: 0.05,
  });

  const ground = new THREE.Mesh(terrainGeo, snowMat);
  ground.receiveShadow = true;
  group.add(ground);

  // Decorative Candy Canes framing the snowy glade
  const caneLeft = createCandyCane(0.9);
  caneLeft.position.set(-4.55, 0.02, 2.35);
  caneLeft.rotation.y = 0.7;
  caneLeft.rotation.z = -0.12;
  group.add(caneLeft);

  const caneRight = createCandyCane(0.9);
  caneRight.position.set(4.1, 0.02, 2.1);
  caneRight.rotation.y = -2.4;
  caneRight.rotation.z = 0.12;
  group.add(caneRight);

  // =========================================================================
  // 2. INTERACTIVE 3D PROP #1: Festive Lantern Post (Toggles Lights!)
  // =========================================================================
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-3.95, 0.02, -0.55);
  lanternGroup.rotation.y = 0.35;
  group.add(lanternGroup);

  const ironMat = new THREE.MeshStandardMaterial({ color: "#361c22", metalness: 0.65, roughness: 0.32 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#ffd773",
    emissive: "#a66d17",
    emissiveIntensity: 0.28,
    metalness: 0.78,
    roughness: 0.22,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: "#d91e3a",
    emissive: "#6e0a1b",
    emissiveIntensity: 0.25,
    roughness: 0.32,
  });

  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.3, 8), ironMat);
  lBase.position.y = 0.15;
  tagMesh(lBase, "lantern");
  lanternGroup.add(lBase);

  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 2.85, 8), ironMat);
  lPole.position.y = 1.55;
  lPole.castShadow = true;
  tagMesh(lPole, "lantern");
  lanternGroup.add(lPole);

  // Wreath + red bow wrapped around the lantern pole
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.065, 8, 18),
    new THREE.MeshStandardMaterial({ color: "#1a6646", roughness: 0.75 }),
  );
  wreath.position.set(0, 2.15, 0.1);
  tagMesh(wreath, "lantern");
  lanternGroup.add(wreath);

  const wreathBow = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), crimsonMat);
  wreathBow.position.set(0, 2.38, 0.15);
  tagMesh(wreathBow, "lantern");
  lanternGroup.add(wreathBow);

  const lArm = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 18, Math.PI), ironMat);
  lArm.position.set(0.32, 2.92, 0);
  tagMesh(lArm, "lantern");
  lanternGroup.add(lArm);

  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 6), goldMat);
  lCap.position.set(0.64, 2.82, 0);
  tagMesh(lCap, "lantern");
  lanternGroup.add(lCap);

  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: "#ffe39c",
    emissive: "#ffb940",
    emissiveIntensity: 2.3,
    roughness: 0.15,
  });
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 6), lanternGlassMat);
  lanternGlass.position.set(0.64, 2.58, 0);
  tagMesh(lanternGlass, "lantern");
  lanternGroup.add(lanternGlass);

  const lanternLight = new THREE.PointLight("#ffc86e", 4.0, 11, 1.6);
  lanternLight.position.set(0.64, 2.55, 0);
  lanternGroup.add(lanternLight);

  // =========================================================================
  // 3. INTERACTIVE 3D PROP #2: Red Holiday Letter Postbox (Opens Christmas Card!)
  // =========================================================================
  const postboxGroup = new THREE.Group();
  postboxGroup.position.set(-3.65, 0.04, 2.35);
  postboxGroup.rotation.y = 0.48;
  group.add(postboxGroup);

  const postWood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 1.05, 8),
    new THREE.MeshStandardMaterial({ color: "#5c3329", roughness: 0.85 }),
  );
  postWood.position.y = 0.52;
  postWood.castShadow = true;
  tagMesh(postWood, "card");
  postboxGroup.add(postWood);

  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.42), crimsonMat);
  boxBody.position.y = 1.15;
  boxBody.castShadow = true;
  tagMesh(boxBody, "card");
  postboxGroup.add(boxBody);

  const boxRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.56, 16, 1, false, 0, Math.PI), crimsonMat);
  boxRoof.rotation.z = Math.PI / 2;
  boxRoof.position.y = 1.36;
  tagMesh(boxRoof, "card");
  postboxGroup.add(boxRoof);

  // Golden trim band around postbox
  const boxTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.44), goldMat);
  boxTrim.position.y = 1.04;
  tagMesh(boxTrim, "card");
  postboxGroup.add(boxTrim);

  // Bobbing cream letter envelope with glowing crimson wax seal
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0, 1.66, 0.08);
  postboxGroup.add(envelopeGroup);

  const envelopeBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.04),
    new THREE.MeshStandardMaterial({
      color: "#fff5e8",
      emissive: "#ffcf99",
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );
  tagMesh(envelopeBody, "card");
  envelopeGroup.add(envelopeBody);

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14),
    new THREE.MeshStandardMaterial({
      color: "#ff2a4d",
      emissive: "#e6193c",
      emissiveIntensity: 1.15,
      roughness: 0.2,
    }),
  );
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, 0.01, 0.025);
  tagMesh(waxSeal, "card");
  envelopeGroup.add(waxSeal);

  // =========================================================================
  // 4. INTERACTIVE 3D PROP #3: Vintage Red & Gold Music Box (Plays Holiday Melody!)
  // =========================================================================
  const musicBoxRoot = new THREE.Group();
  musicBoxRoot.position.set(2.55, 0.02, 1.68);
  musicBoxRoot.rotation.y = -0.52;
  group.add(musicBoxRoot);

  // Cozy snowy tree stump pedestal
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.58, 0.72, 12),
    new THREE.MeshStandardMaterial({ color: "#573226", roughness: 0.9 }),
  );
  stump.position.y = 0.36;
  stump.castShadow = true;
  stump.receiveShadow = true;
  tagMesh(stump, "musicbox");
  musicBoxRoot.add(stump);

  const stumpSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.5, 0.08, 12), snowMat);
  stumpSnow.position.y = 0.73;
  tagMesh(stumpSnow, "musicbox");
  musicBoxRoot.add(stumpSnow);

  const musicBox = new THREE.Group();
  musicBox.position.y = 0.77;
  musicBoxRoot.add(musicBox);

  const mbBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.46), crimsonMat);
  mbBase.position.y = 0.17;
  mbBase.castShadow = true;
  tagMesh(mbBase, "musicbox");
  musicBox.add(mbBase);

  const mbGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.055, 0.49), goldMat);
  mbGoldTrim.position.y = 0.33;
  tagMesh(mbGoldTrim, "musicbox");
  musicBox.add(mbGoldTrim);

  // Open slanted lid with golden inner shimmer
  const mbLid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.46), crimsonMat);
  mbLid.position.set(0, 0.52, -0.2);
  mbLid.rotation.x = -0.95;
  tagMesh(mbLid, "musicbox");
  musicBox.add(mbLid);

  // Brass wind-up key on side
  const windKey = new THREE.Group();
  windKey.position.set(0.32, 0.18, 0);
  const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), goldMat);
  keyShaft.rotation.z = Math.PI / 2;
  windKey.add(keyShaft);
  const keyLoop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 16), goldMat);
  keyLoop.position.x = 0.11;
  keyLoop.rotation.y = Math.PI / 2;
  windKey.add(keyLoop);
  tagMesh(keyLoop, "musicbox");
  musicBox.add(windKey);

  // Spinning golden music star figurine on top
  const mbSpinner = new THREE.Group();
  mbSpinner.position.set(0, 0.56, 0.02);
  const spinnerMat = new THREE.MeshStandardMaterial({
    color: "#ffe491",
    emissive: "#ffb833",
    emissiveIntensity: 1.0,
    metalness: 0.65,
    roughness: 0.18,
  });
  const spinnerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), spinnerMat);
  spinnerStar.scale.set(0.85, 1.3, 0.85);
  tagMesh(spinnerStar, "musicbox");
  mbSpinner.add(spinnerStar);
  const spinnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 24), spinnerMat);
  spinnerRing.rotation.x = Math.PI / 2;
  mbSpinner.add(spinnerRing);
  musicBox.add(mbSpinner);

  // =========================================================================
  // 5. INTERACTIVE 3D PROP #4: Festive Snow Globe (Changes Snowfall Intensity!)
  // =========================================================================
  const globeGroup = new THREE.Group();
  globeGroup.position.set(3.25, 0.04, 0.35);
  group.add(globeGroup);

  const globePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.42, 16), crimsonMat);
  globePedestal.position.y = 0.21;
  globePedestal.castShadow = true;
  tagMesh(globePedestal, "snowglobe");
  globeGroup.add(globePedestal);

  const globeGoldBand = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 8, 24), goldMat);
  globeGoldBand.rotation.x = Math.PI / 2;
  globeGoldBand.position.y = 0.41;
  tagMesh(globeGoldBand, "snowglobe");
  globeGroup.add(globeGoldBand);

  const globeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 24, 24),
    new THREE.MeshPhysicalMaterial({
      color: "#ffeef2",
      emissive: "#ff99ad",
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.62,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    }),
  );
  globeGlass.position.y = 0.84;
  tagMesh(globeGlass, "snowglobe");
  globeGroup.add(globeGlass);

  // Miniature glowing evergreen & tiny star inside snow globe
  const miniTree = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: "#1d6e4c", roughness: 0.6 }),
  );
  miniTree.position.y = 0.74;
  globeGroup.add(miniTree);

  const miniStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06, 0),
    new THREE.MeshStandardMaterial({ color: "#ffe68a", emissive: "#ffc947", emissiveIntensity: 1.8 }),
  );
  miniStar.position.y = 0.98;
  globeGroup.add(miniStar);

  // 6. Surrounding Snowy Pine Forest Ring
  const pineCount = 20;
  for (let i = 0; i < pineCount; i++) {
    const angle = (i / pineCount) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.06);
    const isFrontCorridor = Math.sin(angle) > 0.5 && Math.abs(Math.cos(angle)) < 0.7;
    const dist = (isFrontCorridor ? 13.8 : 8.8) + (i % 3) * 2.4;
    const scale = 0.85 + ((i * 37) % 10) * 0.085;
    const pine = createBackgroundPine(scale);
    pine.position.set(Math.cos(angle) * dist, 0.08, Math.sin(angle) * dist);
    pine.rotation.y = angle * 1.7;
    group.add(pine);
  }

  // 7. Drifting Snowfall Particle Field
  const flakeTex = createSoftCircleTexture();
  const snowCount = 1600;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowPhases = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 19;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    snowSpeeds[i] = 0.55 + Math.random() * 0.95;
    snowPhases[i] = Math.random() * Math.PI * 2;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
  const snowPointsMat = new THREE.PointsMaterial({
    map: flakeTex,
    color: "#fff8f2",
    size: 0.16,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
  group.add(snowPoints);

  // 8. Warm Floating Golden & Ruby Holiday Fireflies
  const moteCount = 115;
  const motePositions = new Float32Array(moteCount * 3);
  const moteColors = new Float32Array(moteCount * 3);
  const moteBase: Array<{ angle: number; radius: number; y: number; speed: number }> = [];
  const moteColorChoices = [
    new THREE.Color("#ffe28a"),
    new THREE.Color("#ff5c7c"),
    new THREE.Color("#fff4d4"),
    new THREE.Color("#ff99aa"),
  ];

  for (let i = 0; i < moteCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.7 + Math.random() * 6.5;
    const y = 0.4 + Math.random() * 5.8;
    moteBase.push({ angle, radius, y, speed: 0.12 + Math.random() * 0.25 });
    motePositions[i * 3] = Math.cos(angle) * radius;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(angle) * radius;
    const c = moteColorChoices[i % moteColorChoices.length];
    moteColors[i * 3] = c.r;
    moteColors[i * 3 + 1] = c.g;
    moteColors[i * 3 + 2] = c.b;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute("color", new THREE.BufferAttribute(moteColors, 3));
  const motePoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: flakeTex,
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(motePoints);

  let hoveredProp: PropHoverType = null;
  let lightsOn = true;
  let musicPlaying = false;

  return {
    group,
    interactiveMeshes,
    getPropWorldPos(type) {
      const target = new THREE.Vector3();
      if (type === "lantern") lanternGlass.getWorldPosition(target);
      else if (type === "card") envelopeGroup.getWorldPosition(target);
      else if (type === "musicbox") mbSpinner.getWorldPosition(target);
      else globeGlass.getWorldPosition(target);
      return target;
    },
    setHoveredProp(type) {
      hoveredProp = type;
    },
    setLightsOn(on) {
      lightsOn = on;
    },
    setMusicPlaying(playing) {
      musicPlaying = playing;
    },
    update(elapsed, delta, snowIntensity, reducedMotion) {
      // Snowfall animation
      const snowMult = snowIntensity === "calm" ? 0.22 : snowIntensity === "blizzard" ? 2.4 : 1.0;
      const windMult = snowIntensity === "calm" ? 0.18 : snowIntensity === "blizzard" ? 2.2 : 0.65;
      snowPointsMat.opacity = snowIntensity === "calm" ? 0.35 : snowIntensity === "blizzard" ? 0.96 : 0.82;

      if (!reducedMotion) {
        const sPos = snowGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < snowCount; i++) {
          let x = sPos.getX(i);
          let y = sPos.getY(i);
          let z = sPos.getZ(i);

          y -= snowSpeeds[i] * snowMult * delta;
          x += Math.sin(elapsed * 0.7 + snowPhases[i]) * 0.35 * windMult * delta;
          z += Math.cos(elapsed * 0.55 + snowPhases[i]) * 0.25 * windMult * delta;

          if (y < -0.2) {
            y = 18.5 + Math.random() * 1.5;
            x = (Math.random() - 0.5) * 34;
            z = (Math.random() - 0.5) * 34;
          }
          sPos.setXYZ(i, x, y, z);
        }
        sPos.needsUpdate = true;

        const mPos = moteGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          const b = moteBase[i];
          const a = b.angle + elapsed * b.speed;
          const y = ((b.y + elapsed * 0.16) % 6.2) + 0.35;
          mPos.setXYZ(i, Math.cos(a) * b.radius, y, Math.sin(a) * b.radius);
        }
        mPos.needsUpdate = true;

        // Envelope gently floats & tilts invitingly
        const envHover = hoveredProp === "card" ? 0.14 : 0;
        envelopeGroup.position.y = THREE.MathUtils.lerp(
          envelopeGroup.position.y,
          1.66 + Math.sin(elapsed * 2.4) * 0.055 + envHover,
          Math.min(1, delta * 9),
        );
        envelopeGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.18;

        // Music box spins lively when music is playing!
        const spinSpeed = musicPlaying ? 3.2 : 0.45;
        mbSpinner.rotation.y += delta * spinSpeed;
        mbSpinner.position.y = 0.56 + (musicPlaying ? Math.sin(elapsed * 5.0) * 0.04 : 0);
        if (musicPlaying) {
          windKey.rotation.x += delta * 2.4;
        }
        spinnerMat.emissiveIntensity = musicPlaying ? 1.85 + Math.sin(elapsed * 6) * 0.4 : 0.85;

        // Mini star inside snow globe spins gently
        miniStar.rotation.y = elapsed * (snowIntensity === "blizzard" ? 3.0 : 1.0);
      }

      // Hover scale feedback for props
      const lerpScale = (obj: THREE.Object3D, hovered: boolean) => {
        const s = hovered ? 1.08 : 1.0;
        obj.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 10));
      };
      lerpScale(postboxGroup, hoveredProp === "card");
      lerpScale(musicBox, hoveredProp === "musicbox");
      lerpScale(globeGroup, hoveredProp === "snowglobe");

      // Lantern warm glow
      const targetLanternIntensity = lightsOn ? (hoveredProp === "lantern" ? 3.0 : 2.2) : 0.35;
      lanternGlassMat.emissiveIntensity = THREE.MathUtils.lerp(
        lanternGlassMat.emissiveIntensity,
        targetLanternIntensity,
        Math.min(1, delta * 7),
      );
      lanternLight.intensity = THREE.MathUtils.lerp(
        lanternLight.intensity,
        lightsOn ? 4.2 : 0.7,
        Math.min(1, delta * 7),
      );
    },
  };
}
