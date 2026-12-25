import * as THREE from "three";
import { GIFT_CONFIG, type GiftBoxMessage } from "@/config/gift";

export interface GiftBoxInstance {
  config: GiftBoxMessage;
  group: THREE.Group;
  lidGroup: THREE.Group;
  opened: boolean;
  openProgress: number;
  baseY: number;
  boxHeight: number;
}

export interface GiftsController {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  openGiftById: (id: string) => { gift: GiftBoxMessage; worldPos: THREE.Vector3 } | null;
  setHoveredGiftId: (id: string | null) => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
}

export interface SparkleSystemController {
  group: THREE.Group;
  emitBurst: (origin: THREE.Vector3, colors: string[], count?: number, spread?: number) => void;
  update: (delta: number) => void;
}

function createGiftBoxMesh(gift: GiftBoxMessage, size: [number, number, number]): {
  group: THREE.Group;
  lidGroup: THREE.Group;
  meshes: THREE.Object3D[];
} {
  const [w, h, d] = size;
  const group = new THREE.Group();
  const meshes: THREE.Object3D[] = [];

  const tag = (obj: THREE.Object3D) => {
    obj.userData = { interactiveType: "gift", giftId: gift.id };
    meshes.push(obj);
  };

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: gift.boxColor,
    emissive: gift.boxColor,
    emissiveIntensity: 0.16,
    roughness: 0.3,
    metalness: 0.12,
    clearcoat: 0.65,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: gift.ribbonColor,
    emissive: gift.ribbonColor,
    emissiveIntensity: 0.36,
    roughness: 0.24,
    metalness: 0.42,
  });

  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  baseMesh.position.y = h / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  tag(baseMesh);
  group.add(baseMesh);

  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.1), ribbonMat);
  rib1.position.y = h / 2;
  tag(rib1);
  group.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.01, d + 0.02), ribbonMat);
  rib2.position.y = h / 2;
  tag(rib2);
  group.add(rib2);

  const lidGroup = new THREE.Group();
  lidGroup.position.y = h;

  const lidH = 0.13;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, lidH, d + 0.06), boxMat);
  lidMesh.position.y = lidH / 2;
  lidMesh.castShadow = true;
  tag(lidMesh);
  lidGroup.add(lidMesh);

  const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.075, lidH + 0.012, 0.1), ribbonMat);
  lidRib1.position.y = lidH / 2;
  tag(lidRib1);
  lidGroup.add(lidRib1);

  const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, lidH + 0.012, d + 0.075), ribbonMat);
  lidRib2.position.y = lidH / 2;
  tag(lidRib2);
  lidGroup.add(lidRib2);

  const bowGeo = new THREE.TorusGeometry(0.11, 0.032, 8, 16);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(bowGeo, ribbonMat);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    loop.position.set(Math.cos(a) * 0.08, lidH + 0.07, Math.sin(a) * 0.08);
    loop.rotation.y = -a;
    loop.rotation.x = 0.55;
    tag(loop);
    lidGroup.add(loop);
  }

  group.add(lidGroup);
  return { group, lidGroup, meshes };
}

export function createGiftBoxes(): GiftsController {
  const group = new THREE.Group();
  const hitMeshes: THREE.Object3D[] = [];
  const instances: GiftBoxInstance[] = [];

  const placements: Array<{ pos: [number, number, number]; rotY: number; size: [number, number, number] }> = [
    { pos: [-1.02, 0.14, 1.82], rotY: 0.34, size: [0.7, 0.54, 0.7] },
    { pos: [0.08, 0.14, 2.12], rotY: -0.14, size: [0.62, 0.48, 0.62] },
    { pos: [1.18, 0.14, 1.72], rotY: -0.48, size: [0.74, 0.56, 0.64] },
  ];

  GIFT_CONFIG.giftBoxes.forEach((gift, idx) => {
    const p = placements[idx % placements.length];
    const built = createGiftBoxMesh(gift, p.size);
    built.group.position.set(p.pos[0], p.pos[1], p.pos[2]);
    built.group.rotation.y = p.rotY;
    group.add(built.group);
    hitMeshes.push(...built.meshes);
    instances.push({
      config: gift,
      group: built.group,
      lidGroup: built.lidGroup,
      opened: false,
      openProgress: 0,
      baseY: p.pos[1],
      boxHeight: p.size[1],
    });
  });

  let hoveredId: string | null = null;

  return {
    group,
    hitMeshes,
    openGiftById(id) {
      const target = instances.find((g) => g.config.id === id);
      if (!target) return null;
      target.opened = true;
      const worldPos = new THREE.Vector3();
      target.group.getWorldPosition(worldPos);
      worldPos.y += 0.55;
      return { gift: target.config, worldPos };
    },
    setHoveredGiftId(id) {
      hoveredId = id;
    },
    update(elapsed, delta, reducedMotion) {
      for (const item of instances) {
        const isHovered = hoveredId === item.config.id;
        const targetHoverY = isHovered && !reducedMotion ? 0.1 : 0;
        const bob = isHovered && !reducedMotion ? Math.sin(elapsed * 5) * 0.03 : 0;
        item.group.position.y = THREE.MathUtils.lerp(
          item.group.position.y,
          item.baseY + targetHoverY + bob,
          Math.min(1, delta * 9),
        );

        const targetScale = isHovered ? 1.08 : 1.0;
        item.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, delta * 10));

        if (item.opened) {
          item.openProgress = Math.min(1, item.openProgress + delta * 3.4);
          const ease = 1 - Math.pow(1 - item.openProgress, 3);
          item.lidGroup.position.y = item.boxHeight + ease * 0.34;
          item.lidGroup.position.z = -ease * 0.24;
          item.lidGroup.rotation.x = -ease * 0.72;
        }
      }
    },
  };
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  spin: THREE.Vector3;
}

export function createSparkleSystem(): SparkleSystemController {
  const group = new THREE.Group();
  const particles: BurstParticle[] = [];
  const geo = new THREE.OctahedronGeometry(0.055, 0);

  return {
    group,
    emitBurst(origin, colors, count = 22, spread = 2.4) {
      for (let i = 0; i < count; i++) {
        const col = colors[i % colors.length];
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(origin);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (0.45 + Math.random() * 0.75) * spread;
        const vel = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.abs(Math.cos(phi)) * speed + 0.9,
          Math.sin(phi) * Math.sin(theta) * speed,
        );
        group.add(mesh);
        particles.push({
          mesh,
          vel,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.65,
          spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        });
      }
    },
    update(delta) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += delta;
        if (p.life >= p.maxLife) {
          group.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        p.vel.y -= 2.3 * delta;
        p.mesh.position.addScaledVector(p.vel, delta);
        p.mesh.rotation.x += p.spin.x * delta;
        p.mesh.rotation.y += p.spin.y * delta;
        const t = p.life / p.maxLife;
        const scale = Math.max(0.01, (1 - t) * 1.15);
        p.mesh.scale.setScalar(scale);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      }
    },
  };
}
