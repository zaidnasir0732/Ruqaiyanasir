import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type FinishType = 'brass' | 'gold' | 'terracotta';

export function Handi3DViewer({ onClose }: { onClose?: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // UI state for bottom dock
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [explodedVal, setExplodedVal] = useState(0); // 0 to 1
  const [finish, setFinish] = useState<FinishType>('brass');
  const [steamEnabled, setSteamEnabled] = useState(true);
  const [embersHot, setEmbersHot] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'hero' | 'top' | 'close'>('hero');

  // Mutable refs to pass into the requestAnimationFrame loop without re-instantiating WebGL
  const animStateRef = useRef({
    exploded: 0,
    targetExploded: 0,
    steam: true,
    embers: true,
    finish: 'brass' as FinishType,
    cameraTargetPos: new THREE.Vector3(0, 1.8, 3.4),
    controlsTarget: new THREE.Vector3(0, 0.7, 0),
    isInteracting: false,
  });

  // Sync state to mutable ref
  useEffect(() => {
    animStateRef.current.targetExploded = explodedVal;
  }, [explodedVal]);

  useEffect(() => {
    animStateRef.current.steam = steamEnabled;
  }, [steamEnabled]);

  useEffect(() => {
    animStateRef.current.embers = embersHot;
  }, [embersHot]);

  useEffect(() => {
    animStateRef.current.finish = finish;
  }, [finish]);

  useEffect(() => {
    if (cameraPreset === 'hero') {
      animStateRef.current.cameraTargetPos.set(0, 1.8, 3.4);
      animStateRef.current.controlsTarget.set(0, 0.7, 0);
    } else if (cameraPreset === 'top') {
      animStateRef.current.cameraTargetPos.set(0, 3.6, 0.05);
      animStateRef.current.controlsTarget.set(0, 0.7, 0);
    } else if (cameraPreset === 'close') {
      animStateRef.current.cameraTargetPos.set(0.8, 1.1, 1.5);
      animStateRef.current.controlsTarget.set(0, 0.85, 0);
    }
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL per Three.js skill
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. Scene & Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x151311);
    scene.fog = new THREE.FogExp2(0x151311, 0.12);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, 1.8, 3.4);

    // 3. Renderer with PBR standard settings
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // 4. Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.2;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 + 0.05; // don't go below floor
    controls.target.set(0, 0.7, 0);

    controls.addEventListener('start', () => {
      animStateRef.current.isInteracting = true;
    });

    // 6. Lighting Rig: Warm Key + Cool Fill + Studio Rim
    const keyLight = new THREE.DirectionalLight(0xffe6a2, 2.8);
    keyLight.position.set(3, 4.5, 3);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -1.8;
    keyLight.shadow.camera.right = 1.8;
    keyLight.shadow.camera.top = 1.8;
    keyLight.shadow.camera.bottom = -1.8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x768798, 0x1f1c19, 1.2);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 1.5);
    rimLight.position.set(-3, 2.5, -2.5);
    scene.add(rimLight);

    // 7. Procedural Canvas Textures (zero 404 dependencies)
    // Procedural Hammered Brass bump texture
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bumpCtx = bumpCanvas.getContext('2d')!;
    bumpCtx.fillStyle = '#808080';
    bumpCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 450; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 2 + Math.random() * 7;
      const grad = bumpCtx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#888888');
      grad.addColorStop(1, '#555555');
      bumpCtx.fillStyle = grad;
      bumpCtx.beginPath();
      bumpCtx.arc(x, y, r, 0, Math.PI * 2);
      bumpCtx.fill();
    }
    const hammeredBumpTex = new THREE.CanvasTexture(bumpCanvas);
    hammeredBumpTex.wrapS = THREE.RepeatWrapping;
    hammeredBumpTex.wrapT = THREE.RepeatWrapping;
    hammeredBumpTex.repeat.set(4, 4);

    // Procedural Saffron Basmati Rice Color Texture
    const riceCanvas = document.createElement('canvas');
    riceCanvas.width = 256;
    riceCanvas.height = 256;
    const riceCtx = riceCanvas.getContext('2d')!;
    riceCtx.fillStyle = '#f6edd8';
    riceCtx.fillRect(0, 0, 256, 256);
    // Draw saffron threads and birista flakes
    for (let i = 0; i < 180; i++) {
      riceCtx.strokeStyle = Math.random() > 0.4 ? '#e68900' : '#882200';
      riceCtx.lineWidth = 1.5 + Math.random() * 2;
      riceCtx.beginPath();
      const rx = Math.random() * 256;
      const ry = Math.random() * 256;
      riceCtx.moveTo(rx, ry);
      riceCtx.quadraticCurveTo(
        rx + (Math.random() - 0.5) * 16,
        ry + (Math.random() - 0.5) * 16,
        rx + (Math.random() - 0.5) * 24,
        ry + (Math.random() - 0.5) * 24
      );
      riceCtx.stroke();
    }
    const riceTex = new THREE.CanvasTexture(riceCanvas);
    riceTex.colorSpace = THREE.SRGBColorSpace;
    riceTex.wrapS = THREE.RepeatWrapping;
    riceTex.wrapT = THREE.RepeatWrapping;
    riceTex.repeat.set(3, 3);

    // Radial Contact Shadow texture
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
    sGrad.addColorStop(0.5, 'rgba(0,0,0,0.35)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);

    // 8. Ground Contact Shadow Plane
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    // Ground table surface
    const floorGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.04, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1d1b19,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.02;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    // 9. Procedural Composite 3–12 Part Handi Model (THREE.Group)
    const masterGroup = new THREE.Group();
    masterGroup.position.set(0, 0, 0); // bottom-center pivot flush with ground
    scene.add(masterGroup);

    // Materials Library for dynamic finish switching
    const createMaterials = (type: FinishType) => {
      if (type === 'gold') {
        return {
          metal: new THREE.MeshStandardMaterial({
            color: 0xf5cf48,
            metalness: 0.92,
            roughness: 0.18,
            bumpMap: hammeredBumpTex,
            bumpScale: 0.003,
          }),
          accent: new THREE.MeshStandardMaterial({
            color: 0xffd966,
            metalness: 0.95,
            roughness: 0.12,
          }),
        };
      }
      if (type === 'terracotta') {
        return {
          metal: new THREE.MeshStandardMaterial({
            color: 0xaa5035,
            metalness: 0.05,
            roughness: 0.88,
            bumpMap: hammeredBumpTex,
            bumpScale: 0.008,
          }),
          accent: new THREE.MeshStandardMaterial({
            color: 0x82321c,
            metalness: 0.1,
            roughness: 0.8,
          }),
        };
      }
      // default: Royal Antique Brass
      return {
        metal: new THREE.MeshStandardMaterial({
          color: 0xd4af37,
          metalness: 0.88,
          roughness: 0.28,
          bumpMap: hammeredBumpTex,
          bumpScale: 0.004,
        }),
        accent: new THREE.MeshStandardMaterial({
          color: 0x9e7e22,
          metalness: 0.9,
          roughness: 0.22,
        }),
      };
    };

    let activeMats = createMaterials('brass');

    // Part 1: Brazier Pedestal Base (Stand)
    const standGroup = new THREE.Group();
    const standBaseGeo = new THREE.CylinderGeometry(0.65, 0.72, 0.18, 36);
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x33281e,
      roughness: 0.7,
      metalness: 0.4,
    });
    const standBase = new THREE.Mesh(standBaseGeo, standMat);
    standBase.position.y = 0.09;
    standBase.castShadow = !isSoftwareGl;
    standBase.receiveShadow = !isSoftwareGl;
    standGroup.add(standBase);

    // Part 2: Brazier Ember Core (Glowing Coals for Dum heating)
    const emberGeo = new THREE.CylinderGeometry(0.55, 0.58, 0.12, 24);
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0x221108,
      emissive: 0xff3b00,
      emissiveIntensity: 1.4,
      roughness: 0.95,
      metalness: 0.0,
    });
    const emberCore = new THREE.Mesh(emberGeo, emberMat);
    emberCore.position.y = 0.16;
    standGroup.add(emberCore);

    masterGroup.add(standGroup);

    // Part 3: Handi Bowl (LatheGeometry for genuine authentic belly)
    const bowlPts: THREE.Vector2[] = [];
    bowlPts.push(new THREE.Vector2(0.0, 0.0));
    bowlPts.push(new THREE.Vector2(0.48, 0.0));
    bowlPts.push(new THREE.Vector2(0.68, 0.15));
    bowlPts.push(new THREE.Vector2(0.82, 0.42));
    bowlPts.push(new THREE.Vector2(0.78, 0.68));
    bowlPts.push(new THREE.Vector2(0.62, 0.88));
    bowlPts.push(new THREE.Vector2(0.58, 0.94));
    bowlPts.push(new THREE.Vector2(0.64, 0.98)); // outer lip flare
    bowlPts.push(new THREE.Vector2(0.56, 0.98)); // inner lip
    bowlPts.push(new THREE.Vector2(0.52, 0.86)); // inner wall
    bowlPts.push(new THREE.Vector2(0.68, 0.45));
    bowlPts.push(new THREE.Vector2(0.0, 0.12));

    const bowlGeo = new THREE.LatheGeometry(bowlPts, 48);
    bowlGeo.computeVertexNormals();
    const bowlMesh = new THREE.Mesh(bowlGeo, activeMats.metal);
    bowlMesh.position.y = 0.16;
    bowlMesh.castShadow = !isSoftwareGl;
    bowlMesh.receiveShadow = !isSoftwareGl;
    masterGroup.add(bowlMesh);

    // Part 4: Royal Brass Side Handles (Arched with rivets)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.72, 0.72, 0),
      new THREE.Vector3(0.94, 0.65, 0),
      new THREE.Vector3(0.74, 0.52, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 20, 0.024, 12, false);
    const leftHandle = new THREE.Mesh(handleGeo, activeMats.accent);
    leftHandle.position.y = 0.16;
    masterGroup.add(leftHandle);

    const rightHandle = leftHandle.clone();
    rightHandle.rotation.y = Math.PI;
    masterGroup.add(rightHandle);

    // Part 5: Inner Saffron Basmati Rice & Birista Layer (visible when lid lifts)
    const riceGeo = new THREE.CylinderGeometry(0.54, 0.58, 0.35, 32);
    const riceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: riceTex,
      roughness: 0.7,
      metalness: 0.02,
    });
    const riceBed = new THREE.Mesh(riceGeo, riceMat);
    riceBed.position.y = 0.82;
    masterGroup.add(riceBed);

    // Part 6: Atta / Purdah Dough Seal Ring (Torus around rim)
    const sealGeo = new THREE.TorusGeometry(0.61, 0.038, 16, 48);
    const sealMat = new THREE.MeshStandardMaterial({
      color: 0xdec8a5, // wheat dough color
      roughness: 0.95,
      metalness: 0.0,
      bumpMap: hammeredBumpTex,
      bumpScale: 0.005,
    });
    const sealRing = new THREE.Mesh(sealGeo, sealMat);
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.y = 1.14;
    masterGroup.add(sealRing);

    // Part 7 & 8: Domed Lid Group (moves upward with Exploded view slider)
    const lidGroup = new THREE.Group();
    lidGroup.position.y = 1.14;

    const lidPts: THREE.Vector2[] = [];
    lidPts.push(new THREE.Vector2(0.0, 0.28));
    lidPts.push(new THREE.Vector2(0.18, 0.26));
    lidPts.push(new THREE.Vector2(0.38, 0.18));
    lidPts.push(new THREE.Vector2(0.55, 0.06));
    lidPts.push(new THREE.Vector2(0.63, 0.01));
    lidPts.push(new THREE.Vector2(0.64, -0.04));
    lidPts.push(new THREE.Vector2(0.58, -0.04));
    lidPts.push(new THREE.Vector2(0.0, 0.22));

    const lidGeo = new THREE.LatheGeometry(lidPts, 48);
    lidGeo.computeVertexNormals();
    const lidMesh = new THREE.Mesh(lidGeo, activeMats.metal);
    lidMesh.castShadow = !isSoftwareGl;
    lidGroup.add(lidMesh);

    // Part 9: Royal Kalash / Floral Finial Knob
    const finialPts: THREE.Vector2[] = [];
    finialPts.push(new THREE.Vector2(0.0, 0.28));
    finialPts.push(new THREE.Vector2(0.05, 0.32));
    finialPts.push(new THREE.Vector2(0.03, 0.37));
    finialPts.push(new THREE.Vector2(0.09, 0.44));
    finialPts.push(new THREE.Vector2(0.02, 0.49));
    finialPts.push(new THREE.Vector2(0.0, 0.52));

    const finialGeo = new THREE.LatheGeometry(finialPts, 24);
    const finialMesh = new THREE.Mesh(finialGeo, activeMats.accent);
    finialMesh.castShadow = !isSoftwareGl;
    lidGroup.add(finialMesh);

    masterGroup.add(lidGroup);

    // Part 10: Procedural Steam Particles rising from Dum seal
    const particleCount = 45;
    const steamGeo = new THREE.BufferGeometry();
    const steamPos = new Float32Array(particleCount * 3);
    const steamAlpha = new Float32Array(particleCount);
    const steamVel = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.2 + Math.random() * 0.4;
      steamPos[i * 3 + 0] = Math.cos(angle) * radius;
      steamPos[i * 3 + 1] = 1.18 + Math.random() * 0.5;
      steamPos[i * 3 + 2] = Math.sin(angle) * radius;
      steamAlpha[i] = Math.random();
      steamVel[i * 3 + 0] = (Math.random() - 0.5) * 0.004;
      steamVel[i * 3 + 1] = 0.008 + Math.random() * 0.012;
      steamVel[i * 3 + 2] = (Math.random() - 0.5) * 0.004;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));

    // Circular soft steam sprite texture
    const steamCanvas = document.createElement('canvas');
    steamCanvas.width = 64;
    steamCanvas.height = 64;
    const stCtx = steamCanvas.getContext('2d')!;
    const stGrad = stCtx.createRadialGradient(32, 32, 0, 32, 32, 30);
    stGrad.addColorStop(0, 'rgba(255,255,255,0.7)');
    stGrad.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    stGrad.addColorStop(1, 'rgba(255,255,255,0)');
    stCtx.fillStyle = stGrad;
    stCtx.fillRect(0, 0, 64, 64);
    const steamTex = new THREE.CanvasTexture(steamCanvas);

    const steamMat = new THREE.PointsMaterial({
      size: 0.18,
      map: steamTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const steamPoints = new THREE.Points(steamGeo, steamMat);
    scene.add(steamPoints);

    // 10. Animation Loop with Exponential Damping
    let frameId = 0;
    let clock = new THREE.Clock();
    let currentFinish: FinishType = 'brass';

    function tick() {
      const dt = clock.getDelta();
      const st = animStateRef.current;

      // Finish switcher check
      if (st.finish !== currentFinish) {
        currentFinish = st.finish;
        const newMats = createMaterials(currentFinish);
        bowlMesh.material = newMats.metal;
        lidMesh.material = newMats.metal;
        finialMesh.material = newMats.accent;
        leftHandle.material = newMats.accent;
        rightHandle.material = newMats.accent;
      }

      // Smooth exponential damping on exploded lid separation
      st.exploded += (st.targetExploded - st.exploded) * (1 - Math.exp(-9 * dt));
      // Explode lid up to 0.75m above bowl + gentle tilt
      lidGroup.position.y = 1.14 + st.exploded * 0.75;
      lidGroup.rotation.z = st.exploded * 0.12;

      // Atta seal separates slightly with lid
      sealRing.position.y = 1.14 + st.exploded * 0.18;
      sealRing.scale.setScalar(1 + st.exploded * 0.08);

      // Charcoal ember pulsing glow
      if (st.embers) {
        const pulse = 1.2 + Math.sin(clock.getElapsedTime() * 3.5) * 0.35;
        emberMat.emissiveIntensity = pulse;
      } else {
        emberMat.emissiveIntensity = 0.15;
      }

      // Steam animation
      if (st.steam) {
        steamPoints.visible = true;
        const pos = steamGeo.attributes.position.array as Float32Array;
        const baseH = 1.16 + st.exploded * 0.45;
        for (let i = 0; i < particleCount; i++) {
          pos[i * 3 + 0] += steamVel[i * 3 + 0];
          pos[i * 3 + 1] += steamVel[i * 3 + 1];
          pos[i * 3 + 2] += steamVel[i * 3 + 2];

          // Respawn at rim
          if (pos[i * 3 + 1] > baseH + 1.2) {
            const angle = Math.random() * Math.PI * 2;
            const r = 0.2 + Math.random() * 0.35;
            pos[i * 3 + 0] = Math.cos(angle) * r;
            pos[i * 3 + 1] = baseH;
            pos[i * 3 + 2] = Math.sin(angle) * r;
          }
        }
        steamGeo.attributes.position.needsUpdate = true;
      } else {
        steamPoints.visible = false;
      }

      // Camera preset smooth glide (when not actively dragging)
      if (!st.isInteracting) {
        camera.position.lerp(st.cameraTargetPos, 1 - Math.exp(-4 * dt));
        controls.target.lerp(st.controlsTarget, 1 - Math.exp(-4 * dt));
      }

      // Slow gentle turntable rotation when idle
      if (!st.isInteracting && st.exploded < 0.05) {
        masterGroup.rotation.y += 0.25 * dt;
      }

      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[78vh] min-h-[520px] rounded-xl overflow-hidden bg-dark-surface border border-champagne-gold/70 shadow-2xl flex flex-col select-none">
      {/* 3D WebGL Canvas Mount (100% Unobstructed Center Viewport) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Header Badge (Minimal top-left footprint) */}
      <div className="absolute top-4 left-4 z-20 pointer-events-auto flex items-center gap-3">
        <div className="bg-[#151311]/90 border border-champagne-gold/60 rounded-lg px-3.5 py-2 shadow-lg flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-champagne-gold" />
          <div>
            <h3 className="font-headline text-title-md text-champagne-gold leading-tight">
              Royal Dum Handi 3D
            </h3>
            <p className="text-body-xs text-dark-on-surface-variant font-mono">
              Awadhi Saffron Basmati &bull; Charcoal Dum Pukht
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 bg-[#151311]/80 border border-dark-outline-variant rounded-md px-2.5 py-1 text-body-xs text-dark-on-surface-variant font-mono">
          <span className="material-symbols-outlined text-sm">touch_app</span> Drag to rotate &bull; Scroll to zoom
        </div>
      </div>

      {/* Close button if rendered in modal */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[#151311]/90 border border-champagne-gold/60 flex items-center justify-center text-dark-on-surface hover:text-champagne-gold cursor-pointer transition shadow-lg"
          title="Close 3D View"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      )}

      {/* Unified Bottom Control Dock (Zero Viewport Occlusion per Three.js skill) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[95%] max-w-[840px] pointer-events-auto flex flex-col items-center">
        {/* Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="bg-[#1d1b19] border border-champagne-gold/50 rounded-t-md px-4 py-1 text-label-xs text-champagne-gold hover:bg-[#252220] transition cursor-pointer shadow-md -mb-px flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-sm">
            {dockCollapsed ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
          </span>
          {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {/* Floating Control Dock Panel (Solid/rgba surfaces, no backdrop-filter over WebGL) */}
        {!dockCollapsed && (
          <div className="w-full bg-[#1a1715]/95 border border-champagne-gold/60 rounded-xl p-3 sm:p-4 shadow-2xl flex flex-col gap-3 transition-all duration-200">
            {/* Top row: Exploded / Dum Lid Lift Slider */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#211f1d] px-3.5 py-2.5 rounded-lg border border-dark-outline-variant">
              <div className="flex items-center gap-2 shrink-0">
                <span className="material-symbols-outlined text-champagne-gold text-title-md">
                  eject
                </span>
                <span className="text-label-sm font-semibold text-dark-on-surface whitespace-nowrap">
                  Dum Lid Lift &amp; Aromas:
                </span>
                <span className="font-mono text-label-sm text-champagne-gold font-bold w-10 text-right">
                  {Math.round(explodedVal * 100)}%
                </span>
              </div>

              <div className="w-full sm:w-64 flex items-center gap-2">
                <span className="text-label-xs text-dark-on-surface-variant">Sealed</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={explodedVal}
                  onChange={(e) => setExplodedVal(parseFloat(e.target.value))}
                  className="w-full accent-champagne-gold cursor-pointer"
                />
                <span className="text-label-xs text-champagne-gold">Served</span>
              </div>
            </div>

            {/* Bottom row: Finish Swatches, Heat/Steam toggles, Camera views */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-body-xs">
              {/* Materials */}
              <div className="flex items-center gap-1.5">
                <span className="text-dark-on-surface-variant text-label-xs font-medium">Finish:</span>
                <button
                  type="button"
                  onClick={() => setFinish('brass')}
                  className={`px-2.5 py-1 rounded-sm text-label-xs transition cursor-pointer ${
                    finish === 'brass'
                      ? 'bg-champagne-gold text-dark-surface font-semibold shadow-xs'
                      : 'bg-[#262320] text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Antique Brass
                </button>
                <button
                  type="button"
                  onClick={() => setFinish('gold')}
                  className={`px-2.5 py-1 rounded-sm text-label-xs transition cursor-pointer ${
                    finish === 'gold'
                      ? 'bg-champagne-gold text-dark-surface font-semibold shadow-xs'
                      : 'bg-[#262320] text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  24K Gold
                </button>
                <button
                  type="button"
                  onClick={() => setFinish('terracotta')}
                  className={`px-2.5 py-1 rounded-sm text-label-xs transition cursor-pointer ${
                    finish === 'terracotta'
                      ? 'bg-champagne-gold text-dark-surface font-semibold shadow-xs'
                      : 'bg-[#262320] text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Clay Matka
                </button>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSteamEnabled((s) => !s)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-label-xs cursor-pointer transition ${
                    steamEnabled
                      ? 'bg-champagne-gold/20 text-champagne-gold border border-champagne-gold/50'
                      : 'bg-[#262320] text-dark-on-surface-variant border border-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">air</span>
                  Steam {steamEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setEmbersHot((e) => !e)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-label-xs cursor-pointer transition ${
                    embersHot
                      ? 'bg-warning/20 text-warning border border-warning/50'
                      : 'bg-[#262320] text-dark-on-surface-variant border border-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">local_fire_department</span>
                  Charcoal {embersHot ? 'HOT' : 'LOW'}
                </button>
              </div>

              {/* Camera Presets */}
              <div className="flex items-center gap-1">
                <span className="text-dark-on-surface-variant text-label-xs font-medium">View:</span>
                <button
                  type="button"
                  onClick={() => setCameraPreset('hero')}
                  className={`px-2 py-1 rounded-sm text-label-xs cursor-pointer ${
                    cameraPreset === 'hero'
                      ? 'text-champagne-gold font-bold underline'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  45° Hero
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('top')}
                  className={`px-2 py-1 rounded-sm text-label-xs cursor-pointer ${
                    cameraPreset === 'top'
                      ? 'text-champagne-gold font-bold underline'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Top Dastarkhwan
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('close')}
                  className={`px-2 py-1 rounded-sm text-label-xs cursor-pointer ${
                    cameraPreset === 'close'
                      ? 'text-champagne-gold font-bold underline'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Atta Seal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
