"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  ORNAMENT_STYLES,
  type GiftBoxMessage,
  type LightPalette,
} from "@/config/gift";
import { createAuroraSky } from "@/lib/three/auroraSky";
import {
  createWinterEnvironment,
  type PropHoverType,
  type SnowIntensity,
} from "@/lib/three/winterEnvironment";
import { createChristmasTree } from "@/lib/three/christmasTree";
import { createSnowman } from "@/lib/three/snowman";
import { createGiftBoxes, createSparkleSystem } from "@/lib/three/giftsAndParticles";

interface AuroraSceneProps {
  lightsOn: boolean;
  palette: LightPalette;
  snowIntensity: SnowIntensity;
  musicPlaying: boolean;
  snowmanQuote: { text: string; key: number } | null;
  onOrnamentAdded: (ornamentName: string) => void;
  onSnowmanPoked: () => void;
  onGiftOpened: (gift: GiftBoxMessage) => void;
  onStarClicked: () => void;
  onCardOpened: () => void;
  onMusicBoxClicked: () => void;
  onLanternClicked: () => void;
  onSnowGlobeClicked: () => void;
}

export function AuroraScene({
  lightsOn,
  palette,
  snowIntensity,
  musicPlaying,
  snowmanQuote,
  onOrnamentAdded,
  onSnowmanPoked,
  onGiftOpened,
  onStarClicked,
  onCardOpened,
  onMusicBoxClicked,
  onLanternClicked,
  onSnowGlobeClicked,
}: AuroraSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Latest props in refs so the Three.js loop stays uninterrupted
  const lightsOnRef = useRef(lightsOn);
  const paletteRef = useRef(palette);
  const snowIntensityRef = useRef(snowIntensity);
  const musicPlayingRef = useRef(musicPlaying);
  const ornamentCycleRef = useRef(0);

  const callbacksRef = useRef({
    onOrnamentAdded,
    onSnowmanPoked,
    onGiftOpened,
    onStarClicked,
    onCardOpened,
    onMusicBoxClicked,
    onLanternClicked,
    onSnowGlobeClicked,
  });

  lightsOnRef.current = lightsOn;
  paletteRef.current = palette;
  snowIntensityRef.current = snowIntensity;
  musicPlayingRef.current = musicPlaying;
  callbacksRef.current = {
    onOrnamentAdded,
    onSnowmanPoked,
    onGiftOpened,
    onStarClicked,
    onCardOpened,
    onMusicBoxClicked,
    onLanternClicked,
    onSnowGlobeClicked,
  };

  const syncRef = useRef<{
    setLightsOn: (on: boolean) => void;
    setPalette: (p: LightPalette) => void;
    setMusicPlaying: (playing: boolean) => void;
  } | null>(null);

  useEffect(() => {
    syncRef.current?.setLightsOn(lightsOn);
  }, [lightsOn]);

  useEffect(() => {
    syncRef.current?.setPalette(palette);
  }, [palette]);

  useEffect(() => {
    syncRef.current?.setMusicPlaying(musicPlaying);
  }, [musicPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError("WebGL could not be initialized on this browser.");
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Scene & Cozy Deep Burgundy-Winter Fog
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#220914", 0.02);

    // Camera & OrbitControls framed cleanly to show tree star, snowman, postbox, gifts, music box & snow globe
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0.35, 3.7, 11.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.0, 2.55, 0.35);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 17.5;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.25;
    controls.update();

    const stopAutoRotate = () => {
      controls.autoRotate = false;
    };
    controls.addEventListener("start", stopAutoRotate);

    // Post-processing with warm holiday bloom
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.56, 0.52, 0.74);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // Warm Red-Christmas Lighting Rig
    const hemiLight = new THREE.HemisphereLight("#ffdec7", "#3d1220", 1.12);
    scene.add(hemiLight);

    const moonKeyLight = new THREE.DirectionalLight("#ffe5be", 1.38);
    moonKeyLight.position.set(10, 16, 10);
    moonKeyLight.castShadow = true;
    moonKeyLight.shadow.mapSize.set(1024, 1024);
    moonKeyLight.shadow.camera.near = 2;
    moonKeyLight.shadow.camera.far = 36;
    moonKeyLight.shadow.camera.left = -10;
    moonKeyLight.shadow.camera.right = 10;
    moonKeyLight.shadow.camera.top = 10;
    moonKeyLight.shadow.camera.bottom = -10;
    moonKeyLight.shadow.bias = -0.0005;
    scene.add(moonKeyLight);

    const rubyRimLight = new THREE.DirectionalLight("#ff6e8a", 0.9);
    rubyRimLight.position.set(-10, 8, -9);
    scene.add(rubyRimLight);

    const treeCoreGlow = new THREE.PointLight("#ffd27d", 2.4, 10.5, 1.7);
    treeCoreGlow.position.set(0, 2.7, 0.6);
    scene.add(treeCoreGlow);

    // Build Modular 3D World
    const sky = createAuroraSky(paletteRef.current);
    const env = createWinterEnvironment();
    env.setMusicPlaying(musicPlayingRef.current);
    env.setLightsOn(lightsOnRef.current);
    const tree = createChristmasTree(paletteRef.current);
    const snowman = createSnowman();
    const gifts = createGiftBoxes();
    const sparkles = createSparkleSystem();

    scene.add(sky.group);
    scene.add(env.group);
    scene.add(tree.group);
    scene.add(snowman.group);
    scene.add(gifts.group);
    scene.add(sparkles.group);

    // All directly clickable 3D elements
    const interactiveObjects: THREE.Object3D[] = [
      tree.starMesh,
      ...snowman.hitMeshes,
      ...gifts.hitMeshes,
      ...env.interactiveMeshes,
      ...tree.treeMeshes,
    ];

    syncRef.current = {
      setLightsOn: (on) => {
        tree.setLightsOn(on);
        env.setLightsOn(on);
        treeCoreGlow.intensity = on ? 2.4 : 0.45;
      },
      setPalette: (p) => {
        tree.setPalette(p);
        sky.setPalette(p);
        treeCoreGlow.color.set(p.starColor);
      },
      setMusicPlaying: (playing) => {
        env.setMusicPlaying(playing);
      },
    };

    // Raycasting for hover cues & direct clicks
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getHitFromEvent = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveObjects, false);
      return hits[0] ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (!hit) {
        renderer.domElement.style.cursor = "grab";
        gifts.setHoveredGiftId(null);
        env.setHoveredProp(null);
        setHoverHint(null);
        return;
      }

      const type = hit.object.userData?.interactiveType as string | undefined;
      renderer.domElement.style.cursor = "pointer";

      if (type === "gift") {
        gifts.setHoveredGiftId(hit.object.userData.giftId as string);
        env.setHoveredProp(null);
        setHoverHint("Click gift box to unwrap a surprise");
      } else {
        gifts.setHoveredGiftId(null);
        const propType: PropHoverType =
          type === "lantern" || type === "card" || type === "musicbox" || type === "snowglobe" ? type : null;
        env.setHoveredProp(propType);

        if (type === "snowman") {
          setHoverHint("Click snowman to poke him");
        } else if (type === "star") {
          setHoverHint("Click golden star for a light show & theme change");
        } else if (type === "tree") {
          const nextStyle = ORNAMENT_STYLES[ornamentCycleRef.current % ORNAMENT_STYLES.length];
          setHoverHint(`Click tree to hang a ${nextStyle.name}`);
        } else if (type === "card") {
          setHoverHint("Click red postbox to read your Christmas letter");
        } else if (type === "musicbox") {
          setHoverHint(
            musicPlayingRef.current
              ? "Click music box to pause Christmas melody"
              : "Click music box to play Christmas melody",
          );
        } else if (type === "lantern") {
          setHoverHint(
            lightsOnRef.current
              ? "Click lantern to dim to starry candlelight"
              : "Click lantern to brighten holiday lights",
          );
        } else if (type === "snowglobe") {
          setHoverHint("Click snow globe to change snowfall");
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 7) return;

      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (!hit) return;

      e.stopPropagation();
      const type = hit.object.userData?.interactiveType as string | undefined;

      if (type === "snowman") {
        const { worldPos } = snowman.poke();
        sparkles.emitBurst(worldPos, ["#fff6ee", "#ff4766", "#ffe08a", "#ffb8c6"], 26, 2.4);
        callbacksRef.current.onSnowmanPoked();
      } else if (type === "star") {
        tree.triggerStarCascade();
        sky.triggerAuroraSurge();
        sparkles.emitBurst(new THREE.Vector3(0, 6.02, 0), paletteRef.current.colors, 42, 3.6);
        callbacksRef.current.onStarClicked();
      } else if (type === "gift") {
        const giftId = hit.object.userData.giftId as string;
        const result = gifts.openGiftById(giftId);
        if (result) {
          sparkles.emitBurst(
            result.worldPos,
            [result.gift.boxColor, result.gift.ribbonColor, "#fff6ee", "#ffe08a"],
            30,
            2.8,
          );
          callbacksRef.current.onGiftOpened(result.gift);
        }
      } else if (type === "card") {
        sparkles.emitBurst(env.getPropWorldPos("card"), ["#ff3855", "#ffe08a", "#fff6ee"], 24, 2.2);
        callbacksRef.current.onCardOpened();
      } else if (type === "musicbox") {
        sparkles.emitBurst(env.getPropWorldPos("musicbox"), ["#ffe08a", "#ff5c7c", "#fff6ee"], 24, 2.1);
        callbacksRef.current.onMusicBoxClicked();
      } else if (type === "lantern") {
        sparkles.emitBurst(env.getPropWorldPos("lantern"), ["#ffe28a", "#ff9e5e", "#fff6ee"], 20, 2.0);
        callbacksRef.current.onLanternClicked();
      } else if (type === "snowglobe") {
        sparkles.emitBurst(env.getPropWorldPos("snowglobe"), ["#ffffff", "#ffdce5", "#ffe8b3"], 28, 2.4);
        callbacksRef.current.onSnowGlobeClicked();
      } else if (type === "tree") {
        const style = ORNAMENT_STYLES[ornamentCycleRef.current % ORNAMENT_STYLES.length];
        ornamentCycleRef.current += 1;
        const worldNormal = hit.face
          ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
          : null;
        const placedPos = tree.addOrnamentAt(hit.point, worldNormal, style.id);
        sparkles.emitBurst(placedPos, [style.color, "#ffe494", "#fff6ee"], 18, 1.9);
        callbacksRef.current.onOrnamentAdded(style.name);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const headAnchor = new THREE.Vector3();
    let frameId = 0;
    let musicSparkleTimer = 0;

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      controls.update();
      sky.update(elapsed, delta, reducedMotion);
      env.update(elapsed, delta, snowIntensityRef.current, reducedMotion);
      tree.update(elapsed, delta, reducedMotion);
      snowman.update(elapsed, delta, reducedMotion);
      gifts.update(elapsed, delta, reducedMotion);
      sparkles.update(delta);

      // Gentle ambient golden sparkles rising from the music box while playing!
      if (musicPlayingRef.current && !reducedMotion) {
        musicSparkleTimer += delta;
        if (musicSparkleTimer > 0.7) {
          musicSparkleTimer = 0;
          sparkles.emitBurst(env.getPropWorldPos("musicbox"), ["#ffe394", "#ff6b81", "#fff6ee"], 4, 0.9);
        }
      }

      // Position snowman speech bubble DOM node directly (zero React re-renders per frame!)
      const bubbleEl = bubbleRef.current;
      if (bubbleEl) {
        snowman.getHeadTopWorldPos(headAnchor);
        headAnchor.project(camera);
        const visible = headAnchor.z > -1 && headAnchor.z < 1;
        if (visible) {
          const rect = renderer.domElement.getBoundingClientRect();
          const sx = (headAnchor.x * 0.5 + 0.5) * rect.width;
          const sy = (-headAnchor.y * 0.5 + 0.5) * rect.height;
          const clampedX = Math.min(Math.max(sx, 125), rect.width - 125);
          const clampedY = Math.min(Math.max(sy - 14, 96), rect.height - 96);
          bubbleEl.style.left = `${clampedX}px`;
          bubbleEl.style.top = `${clampedY}px`;
          bubbleEl.style.visibility = "visible";
        } else {
          bubbleEl.style.visibility = "hidden";
        }
      }

      composer.render();
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      window.removeEventListener("resize", onResize);
      controls.removeEventListener("start", stopAutoRotate);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      syncRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[#16060d] p-6 text-center text-rose-50">
        <div className="festive-glass max-w-md rounded-3xl p-8">
          <h2 className="font-display text-3xl font-semibold text-amber-200">Christmas Wonderland</h2>
          <p className="mt-3 text-sm text-rose-100/80">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        role="img"
        aria-label="Interactive 3D Red Christmas Wonderland with an evergreen tree, snowman, red letter postbox, wrapped gifts, music box, lantern post, and snow globe"
      />

      {/* Directly positioned Snowman speech bubble */}
      {snowmanQuote && (
        <div
          ref={bubbleRef}
          key={snowmanQuote.key}
          className="snowman-bubble festive-glass pointer-events-none fixed z-20 max-w-[240px] rounded-2xl border-amber-200/45 px-4 py-2.5 text-center text-xs font-medium text-amber-50 shadow-xl"
          style={{ left: "30%", top: "38%" }}
        >
          {snowmanQuote.text}
        </div>
      )}

      {/* Subtle hover hint whisper near bottom center */}
      {hoverHint && (
        <div
          aria-hidden="true"
          className="festive-glass pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide text-amber-100 shadow-lg"
        >
          {hoverHint}
        </div>
      )}
    </div>
  );
}
