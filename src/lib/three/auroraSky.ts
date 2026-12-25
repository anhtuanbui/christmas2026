import * as THREE from "three";
import type { LightPalette } from "@/config/gift";

export interface AuroraSkyController {
  group: THREE.Group;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  setPalette: (palette: LightPalette) => void;
  triggerAuroraSurge: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform float uSurge;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float horizonBlend = smoothstep(0.45, 0.70, h);
    float zenithBlend = smoothstep(0.64, 0.96, h);

    vec3 col = mix(uHorizonColor, uMidColor, horizonBlend);
    col = mix(col, uTopColor, zenithBlend);

    // Warm festive crimson-gold horizon glow
    float warmBand = exp(-pow((dir.y - 0.12) * 5.0, 2.0));
    col += vec3(0.24, 0.06, 0.09) * warmBand * (1.0 + uSurge * 0.75);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const RIBBON_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveOffset;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uv.x * 8.0 + uTime * 0.4 + uWaveOffset) * 2.0
               + cos(uv.x * 13.0 - uTime * 0.28 + uWaveOffset * 1.6) * 1.0;
    pos.z += sway * (0.35 + uv.y * 0.85);
    pos.y += sin(uv.x * 5.0 + uTime * 0.32 + uWaveOffset) * 0.8 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveOffset;
  uniform float uSurge;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;

  float hash(float n) {
    return fract(sin(n) * 43758.5453123);
  }

  float noise1D(float x) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), u);
  }

  void main() {
    float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float xCoord = vUv.x * 16.0 + uWaveOffset * 3.0;
    float rays = noise1D(xCoord + uTime * 0.2) * 0.55
               + noise1D(xCoord * 2.3 - uTime * 0.34) * 0.35
               + noise1D(xCoord * 4.8 + uTime * 0.5) * 0.20;
    rays = smoothstep(0.25, 0.96, rays);

    float bottomRim = smoothstep(0.0, 0.2, vUv.y);
    float topFade = pow(1.0 - smoothstep(0.15, 1.0, vUv.y), 1.75);
    float verticalMask = bottomRim * topFade;

    vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.65, vUv.y));
    col = mix(col, uColorC, smoothstep(0.5, 0.95, vUv.y));

    float shimmer = 0.72 + 0.28 * sin(vUv.x * 24.0 - uTime * 1.0 + vUv.y * 4.0);
    float intensity = verticalMask * edgeFade * (0.28 + rays * 0.88) * shimmer * (0.55 + uSurge * 0.8);

    gl_FragColor = vec4(col * (1.1 + uSurge * 0.5), clamp(intensity, 0.0, 0.82));
  }
`;

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSurge;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.85 + aPhase);
    vAlpha = clamp(twinkle + uSurge * 0.3, 0.28, 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (180.0 / max(-mvPosition.z, 1.0)) * (0.85 + twinkle * 0.35);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = exp(-d * d * 26.0);
    float halo = smoothstep(0.5, 0.0, d) * 0.42;
    gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
  }
`;

export function createAuroraSky(initialPalette: LightPalette): AuroraSkyController {
  const group = new THREE.Group();

  // 1. Cozy Deep Velvet Burgundy-Midnight Sky Dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color("#13050d") },
    uMidColor: { value: new THREE.Color("#290c1a") },
    uHorizonColor: { value: new THREE.Color("#4f1a28") },
    uSurge: { value: 0 },
  };

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(72, 32, 24),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  group.add(skyMesh);

  // 2. Soft Shimmering Festive Rose-Crimson & Champagne Sky Ribbons
  const auroraMaterials: THREE.ShaderMaterial[] = [];
  const targetA = new THREE.Color(initialPalette.skyGlowA);
  const targetB = new THREE.Color(initialPalette.skyGlowB);
  const targetC = new THREE.Color(initialPalette.skyGlowC);

  const ribbonConfigs = [
    { radius: 42, height: 17, y: 15.5, rotY: -0.25, arc: Math.PI * 1.1, offset: 0.0 },
    { radius: 48, height: 21, y: 18.5, rotY: 0.4, arc: Math.PI * 1.2, offset: 2.3 },
  ];

  for (const cfg of ribbonConfigs) {
    const geom = new THREE.CylinderGeometry(
      cfg.radius,
      cfg.radius * 0.96,
      cfg.height,
      72,
      10,
      true,
      -cfg.arc * 0.5,
      cfg.arc,
    );

    const mat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWaveOffset: { value: cfg.offset },
        uSurge: { value: 0 },
        uColorA: { value: new THREE.Color(initialPalette.skyGlowA) },
        uColorB: { value: new THREE.Color(initialPalette.skyGlowB) },
        uColorC: { value: new THREE.Color(initialPalette.skyGlowC) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = cfg.y;
    mesh.rotation.y = cfg.rotY;
    group.add(mesh);
    auroraMaterials.push(mat);
  }

  // 3. Warm Twinkling Holiday Starfield
  const starCount = 1350;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);
  const paletteChoices = [
    new THREE.Color("#fff9ee"),
    new THREE.Color("#ffe39c"),
    new THREE.Color("#ffc7d4"),
    new THREE.Color("#ffffff"),
    new THREE.Color("#ffd08a"),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92);
    const r = 52 + Math.random() * 14;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    starSizes[i] = 1.2 + Math.random() * 2.8;
    starPhases[i] = Math.random() * Math.PI * 2;

    const c = paletteChoices[Math.floor(Math.random() * paletteChoices.length)];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute("aColor", new THREE.BufferAttribute(starColors, 3));

  const starUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2) },
    uSurge: { value: 0 },
  };

  const starPoints = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(starPoints);

  // 4. Warm Champagne Winter Moon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(17, 21, -35);

  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 32, 32),
    new THREE.MeshBasicMaterial({ color: "#fff5dc" }),
  );
  moonGroup.add(moonCore);

  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext("2d");
  if (hctx) {
    const grad = hctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, "rgba(255, 236, 188, 0.85)");
    grad.addColorStop(0.35, "rgba(255, 190, 140, 0.34)");
    grad.addColorStop(0.7, "rgba(220, 90, 115, 0.14)");
    grad.addColorStop(1, "rgba(180, 40, 70, 0)");
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
  }
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  moonHalo.scale.set(13, 13, 1);
  moonGroup.add(moonHalo);
  group.add(moonGroup);

  // 5. Golden Shooting Star Streak
  const shootGeo = new THREE.BufferGeometry();
  const shootPositions = new Float32Array(6);
  shootGeo.setAttribute("position", new THREE.BufferAttribute(shootPositions, 3));
  const shootMat = new THREE.LineBasicMaterial({
    color: "#ffeec2",
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
  });
  const shootingStar = new THREE.Line(shootGeo, shootMat);
  group.add(shootingStar);

  let shootTimer = 3.5;
  let shootActive = false;
  let shootProgress = 0;
  const shootStart = new THREE.Vector3();
  const shootDir = new THREE.Vector3();
  let surgeLevel = 0;

  return {
    group,
    setPalette(palette) {
      targetA.set(palette.skyGlowA);
      targetB.set(palette.skyGlowB);
      targetC.set(palette.skyGlowC);
    },
    triggerAuroraSurge() {
      surgeLevel = 1.4;
      shootTimer = 0.05;
    },
    update(elapsed, delta, reducedMotion) {
      const speed = reducedMotion ? 0.2 : 1.0;
      surgeLevel = Math.max(0, surgeLevel - delta * 0.45);

      skyUniforms.uSurge.value = surgeLevel;
      starUniforms.uTime.value = elapsed * speed;
      starUniforms.uSurge.value = surgeLevel;

      for (const mat of auroraMaterials) {
        mat.uniforms.uTime.value = elapsed * speed;
        mat.uniforms.uSurge.value = surgeLevel;
        mat.uniforms.uColorA.value.lerp(targetA, Math.min(1, delta * 2.5));
        mat.uniforms.uColorB.value.lerp(targetB, Math.min(1, delta * 2.5));
        mat.uniforms.uColorC.value.lerp(targetC, Math.min(1, delta * 2.5));
      }

      if (!reducedMotion) {
        starPoints.rotation.y = elapsed * 0.008;

        if (!shootActive) {
          shootTimer -= delta;
          if (shootTimer <= 0) {
            shootActive = true;
            shootProgress = 0;
            const angle = -0.8 + Math.random() * 1.6;
            shootStart.set(Math.sin(angle) * 34, 24 + Math.random() * 11, -32 - Math.random() * 10);
            shootDir.set((Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 8), -7 - Math.random() * 4, 2);
          }
        } else {
          shootProgress += delta * 1.15;
          if (shootProgress >= 1) {
            shootActive = false;
            shootMat.opacity = 0;
            shootTimer = 6 + Math.random() * 9;
          } else {
            const head = shootStart.clone().addScaledVector(shootDir, shootProgress);
            const tail = shootStart.clone().addScaledVector(shootDir, Math.max(0, shootProgress - 0.16));
            const attr = shootGeo.attributes.position as THREE.BufferAttribute;
            attr.setXYZ(0, tail.x, tail.y, tail.z);
            attr.setXYZ(1, head.x, head.y, head.z);
            attr.needsUpdate = true;
            shootMat.opacity = Math.sin(shootProgress * Math.PI) * 0.95;
          }
        }
      } else {
        shootMat.opacity = 0;
      }
    },
  };
}
