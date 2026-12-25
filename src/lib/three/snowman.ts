import * as THREE from "three";

export type SnowmanReaction = "jump" | "wave" | "dance";

export interface SnowmanController {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  poke: () => { reaction: SnowmanReaction; worldPos: THREE.Vector3 };
  getHeadTopWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
}

export function createSnowman(): SnowmanController {
  const group = new THREE.Group();
  group.position.set(-2.65, 0.04, 1.15);
  group.rotation.y = 0.52;

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const hitMeshes: THREE.Object3D[] = [];
  const registerHit = (mesh: THREE.Object3D) => {
    mesh.userData = { interactiveType: "snowman" };
    hitMeshes.push(mesh);
  };

  const snowMat = new THREE.MeshStandardMaterial({
    color: "#fff8f4",
    emissive: "#3b1b24",
    emissiveIntensity: 0.2,
    roughness: 0.54,
    metalness: 0.04,
  });

  // 1. Plump Bottom Snowball
  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), snowMat);
  bottomBall.position.y = 0.56;
  bottomBall.scale.set(1.06, 0.9, 1.04);
  bottomBall.castShadow = true;
  bottomBall.receiveShadow = true;
  registerHit(bottomBall);
  bodyRoot.add(bottomBall);

  // 2. Torso Group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.28;
  bodyRoot.add(torsoGroup);

  const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.49, 24, 24), snowMat);
  midBall.scale.set(1.03, 0.94, 1.02);
  midBall.castShadow = true;
  registerHit(midBall);
  torsoGroup.add(midBall);

  // Glossy Ruby-Red Crystal Buttons
  const buttonMat = new THREE.MeshPhysicalMaterial({
    color: "#e62243",
    emissive: "#a60f29",
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1,
  });
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), buttonMat);
    const y = 0.16 - i * 0.17;
    const z = Math.sqrt(Math.max(0.02, 0.49 * 0.49 - y * y)) + 0.02;
    btn.position.set(0, y, z);
    registerHit(btn);
    torsoGroup.add(btn);
  }

  // Cozy Festive Red Scarf with Warm Cream-Gold Stripes
  const scarfMat = new THREE.MeshStandardMaterial({
    color: "#d91e3a",
    emissive: "#6b0a1b",
    emissiveIntensity: 0.28,
    roughness: 0.82,
  });
  const scarfStripeMat = new THREE.MeshStandardMaterial({
    color: "#ffe6b8",
    emissive: "#8a5a1c",
    emissiveIntensity: 0.22,
    roughness: 0.75,
  });

  const scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.095, 12, 24), scarfMat);
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.y = 0.39;
  registerHit(scarfNeck);
  torsoGroup.add(scarfNeck);

  const scarfTailGroup = new THREE.Group();
  scarfTailGroup.position.set(0.24, 0.35, 0.28);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.055), scarfMat);
  scarfTail.position.set(0.05, -0.18, 0);
  scarfTail.rotation.z = 0.2;
  scarfTailGroup.add(scarfTail);

  const scarfStripe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.07, 0.06), scarfStripeMat);
  scarfStripe.position.set(0.08, -0.32, 0);
  scarfStripe.rotation.z = 0.2;
  scarfTailGroup.add(scarfStripe);
  torsoGroup.add(scarfTailGroup);

  // 3. Twig Arms with Cozy Red Mittens
  const twigMat = new THREE.MeshStandardMaterial({ color: "#5e382e", roughness: 0.9 });

  function createArm(side: -1 | 1): THREE.Group {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.44, 0.14, 0.04);

    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.62, 7), twigMat);
    branch.rotation.z = -side * 1.12;
    branch.position.set(side * 0.28, 0.12, 0);
    armPivot.add(branch);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), scarfMat);
    mitten.scale.set(1.15, 0.9, 0.85);
    mitten.position.set(side * 0.56, 0.25, 0.02);
    registerHit(mitten);
    armPivot.add(mitten);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.022, 8, 14), scarfStripeMat);
    cuff.position.set(side * 0.48, 0.22, 0.01);
    cuff.rotation.y = Math.PI / 2;
    armPivot.add(cuff);

    return armPivot;
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoGroup.add(leftArm);
  torsoGroup.add(rightArm);

  // 4. Head Group (Face + Rosy Cheeks + Carrot Nose + Santa Red Pom-Pom Hat)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.72;
  torsoGroup.add(headGroup);

  const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), snowMat);
  headBall.castShadow = true;
  registerHit(headBall);
  headGroup.add(headBall);

  const eyeMat = new THREE.MeshStandardMaterial({ color: "#1c1218", roughness: 0.15, metalness: 0.2 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), eyeMat);
    eye.position.set(side * 0.125, 0.06, 0.31);
    headGroup.add(eye);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), catchlightMat);
    sparkle.position.set(side * 0.115, 0.075, 0.348);
    headGroup.add(sparkle);

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({
        color: "#ff87a8",
        emissive: "#e84a76",
        emissiveIntensity: 0.35,
        roughness: 0.7,
      }),
    );
    cheek.scale.set(1.25, 0.75, 0.45);
    cheek.position.set(side * 0.195, -0.02, 0.285);
    headGroup.add(cheek);
  }

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.23, 10),
    new THREE.MeshStandardMaterial({ color: "#ff7e38", emissive: "#b34414", emissiveIntensity: 0.2, roughness: 0.55 }),
  );
  nose.rotation.x = Math.PI / 2 + 0.06;
  nose.position.set(0, 0.0, 0.41);
  registerHit(nose);
  headGroup.add(nose);

  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    const angle = i * 0.22;
    dot.position.set(Math.sin(angle) * 0.19, -0.1 + Math.abs(i) * 0.015, Math.cos(angle) * 0.315);
    headGroup.add(dot);
  }

  // Fluffy Red Santa Pom-Pom Hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.2, -0.02);
  hatGroup.rotation.x = -0.14;
  hatGroup.rotation.z = -0.12;
  headGroup.add(hatGroup);

  const hatCuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.285, 0.078, 12, 24),
    new THREE.MeshStandardMaterial({ color: "#fff8f2", roughness: 0.85 }),
  );
  hatCuff.rotation.x = Math.PI / 2;
  hatGroup.add(hatCuff);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 18), scarfMat);
  hatCone.position.y = 0.26;
  registerHit(hatCone);
  hatGroup.add(hatCone);

  const pomPom = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 14, 14),
    new THREE.MeshStandardMaterial({
      color: "#fff8f2",
      emissive: "#ffd6c2",
      emissiveIntensity: 0.22,
      roughness: 0.82,
    }),
  );
  pomPom.position.set(0, 0.56, -0.02);
  registerHit(pomPom);
  hatGroup.add(pomPom);

  const reactionOrder: SnowmanReaction[] = ["jump", "wave", "dance"];
  let reactionCounter = 0;
  let activeReaction: SnowmanReaction | null = null;
  let reactionTime = 0;
  const reactionDuration = 1.25;

  return {
    group,
    hitMeshes,
    poke() {
      const reaction = reactionOrder[reactionCounter % reactionOrder.length];
      reactionCounter += 1;
      activeReaction = reaction;
      reactionTime = 0;

      const worldPos = new THREE.Vector3();
      headGroup.getWorldPosition(worldPos);
      worldPos.y += 0.25;
      return { reaction, worldPos };
    },
    getHeadTopWorldPos(target) {
      headGroup.getWorldPosition(target);
      target.y += 0.92;
      return target;
    },
    update(elapsed, delta, reducedMotion) {
      let jumpY = 0;
      let spinY = 0;
      let scaleX = 1;
      let scaleY = 1;
      let torsoTiltZ = reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.035;
      let headTiltZ = reducedMotion ? 0 : Math.cos(elapsed * 1.8) * 0.045;
      let leftArmRotZ = reducedMotion ? 0 : Math.sin(elapsed * 1.7) * 0.08;
      let rightArmRotZ = reducedMotion ? 0 : -Math.sin(elapsed * 1.7 + 0.6) * 0.08;
      let pomBounce = reducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.015;

      if (activeReaction) {
        reactionTime += delta;
        const p = Math.min(1, reactionTime / reactionDuration);

        if (activeReaction === "jump") {
          const arc = Math.sin(p * Math.PI);
          jumpY = reducedMotion ? 0.12 * arc : arc * 0.62;
          spinY = reducedMotion ? 0 : p * Math.PI * 2;
          scaleY = 1 + (arc > 0.2 ? 0.1 : -0.1) * Math.sin(p * Math.PI * 2);
          scaleX = 1 / Math.sqrt(Math.max(0.85, scaleY));
          leftArmRotZ = 0.72 * arc;
          rightArmRotZ = -0.72 * arc;
          pomBounce = arc * 0.08;
        } else if (activeReaction === "wave") {
          const env = Math.sin(p * Math.PI);
          leftArmRotZ = env * (0.62 + Math.sin(p * Math.PI * 8) * 0.28);
          rightArmRotZ = -env * (0.62 + Math.cos(p * Math.PI * 8) * 0.28);
          headTiltZ = Math.sin(p * Math.PI * 4) * 0.18 * env;
          torsoTiltZ = Math.sin(p * Math.PI * 2) * 0.09;
          pomBounce = Math.abs(Math.sin(p * Math.PI * 6)) * 0.06;
        } else if (activeReaction === "dance") {
          const env = Math.sin(p * Math.PI);
          torsoTiltZ = Math.sin(p * Math.PI * 6) * 0.22 * env;
          headTiltZ = -Math.sin(p * Math.PI * 6) * 0.16 * env;
          jumpY = Math.abs(Math.sin(p * Math.PI * 4)) * 0.16 * env;
          leftArmRotZ = (0.4 + Math.sin(p * Math.PI * 6) * 0.35) * env;
          rightArmRotZ = (-0.4 + Math.sin(p * Math.PI * 6) * 0.35) * env;
        }

        if (reactionTime >= reactionDuration) {
          activeReaction = null;
        }
      }

      bodyRoot.position.y = jumpY;
      bodyRoot.rotation.y = spinY;
      bodyRoot.scale.set(scaleX, scaleY, scaleX);

      torsoGroup.rotation.z = torsoTiltZ;
      headGroup.rotation.z = headTiltZ;
      leftArm.rotation.z = leftArmRotZ;
      rightArm.rotation.z = rightArmRotZ;
      pomPom.position.y = 0.56 + pomBounce;

      if (!reducedMotion) {
        scarfTailGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.09 + (activeReaction ? 0.18 : 0);
      }
    },
  };
}
