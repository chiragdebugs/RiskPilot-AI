import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type NetworkFlowFilter = 'all' | 'suspicious' | 'blocked';

interface PaymentSculptureHeroProps {
  flowFilter: NetworkFlowFilter;
  paused: boolean;
}

type TokenKind = 'approve' | 'review' | 'block';

interface TokenItem {
  kind: TokenKind;
  curve: THREE.CatmullRomCurve3;
  group: THREE.Group;
  discMat: THREE.MeshPhysicalMaterial;
  t: number;
  speed: number;
  wobblePhase: number;
}

const StaticStudioFallback: React.FC<{ flowFilter: NetworkFlowFilter }> = ({ flowFilter }) => (
  <svg
    viewBox="0 0 880 680"
    className="w-full h-full object-contain"
    role="img"
    aria-label="Sculptural studio rendering of the RiskPilot payment clearing chamber and diverging token rails"
  >
    <defs>
      <radialGradient id="studioOrb" cx="62%" cy="38%" r="54%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="65%" stopColor="#E9E5DE" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#E2DED6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="chuteGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#DFDBD3" />
      </linearGradient>
    </defs>
    <circle cx="520" cy="300" r="320" fill="url(#studioOrb)" />
    {/* Sculpted Intake Cylinder */}
    <rect x="590" y="55" width="165" height="230" rx="82" fill="rgba(255,255,255,0.68)" stroke="rgba(22,24,29,0.12)" strokeWidth="2" />
    <ellipse cx="672" cy="275" rx="86" ry="26" fill="#FFFFFF" stroke="rgba(22,24,29,0.16)" strokeWidth="2" />
    {/* Analyzer Iris Ring */}
    <ellipse
      cx="672"
      cy="265"
      rx="58"
      ry="17"
      fill="none"
      stroke={flowFilter === 'blocked' ? '#C63636' : flowFilter === 'suspicious' ? '#B46914' : '#23479E'}
      strokeWidth="4"
      opacity="0.75"
    />
    {/* Smooth S-Curve Ceramic Track */}
    <path
      d="M 650 320 C 560 470, 420 350, 260 450 C 160 510, 90 570, 35 620"
      fill="none"
      stroke="url(#chuteGrad)"
      strokeWidth="66"
      strokeLinecap="round"
    />
    <path
      d="M 650 320 C 560 470, 420 350, 260 450 C 160 510, 90 570, 35 620"
      fill="none"
      stroke="rgba(22,24,29,0.12)"
      strokeWidth="68"
      strokeLinecap="round"
      opacity="0.3"
    />
    {/* Divergent Elevated Intercept Path */}
    <path
      d="M 615 280 C 520 230, 415 215, 290 250"
      fill="none"
      stroke={flowFilter === 'blocked' ? '#C63636' : '#B46914'}
      strokeWidth="6"
      strokeDasharray="8 8"
      opacity={flowFilter === 'all' || flowFilter === 'blocked' || flowFilter === 'suspicious' ? 0.65 : 0.2}
    />
    {/* Iridescent Standing Disc Tokens */}
    <ellipse cx="475" cy="405" rx="22" ry="44" transform="rotate(-14 475 405)" fill="#157A57" opacity="0.82" />
    <ellipse cx="320" cy="415" rx="24" ry="46" transform="rotate(-12 320 415)" fill="#23479E" opacity="0.78" />
    <ellipse cx="165" cy="535" rx="26" ry="49" transform="rotate(-10 165 535)" fill="#157A57" opacity="0.88" />
    <ellipse cx="395" cy="230" rx="18" ry="34" transform="rotate(14 395 230)" fill="#C63636" opacity="0.88" />
  </svg>
);

export const PaymentSculptureHero: React.FC<PaymentSculptureHeroProps> = ({
  flowFilter,
  paused,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<NetworkFlowFilter>(flowFilter);
  const pausedRef = useRef<boolean>(paused);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    filterRef.current = flowFilter;
  }, [flowFilter]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 640;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural Studio Softbox Environment (gives ceramic porcelain & iridescent tokens real studio sheen)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / Math.max(height, 1), 0.1, 80);
    const baseCam = new THREE.Vector3(-0.2, 3.35, 10.2);
    camera.position.copy(baseCam);
    camera.lookAt(0.2, 0.25, 0);

    // Studio Key + Fill Lighting
    const keyLight = new THREE.DirectionalLight(0xfffcf5, 2.2);
    keyLight.position.set(5.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdce6ff, 1.1);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8d2c7, 0.9);
    scene.add(hemiLight);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };

    // Invisible soft shadow-catcher studio floor
    const floorMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(30, 30)),
      trackMat(new THREE.ShadowMaterial({ opacity: 0.13 }))
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const sculpture = new THREE.Group();
    sculpture.position.set(0.35, 0.05, 0);
    sculpture.rotation.y = -0.18;
    scene.add(sculpture);

    // Shared Studio Materials
    const ceramicWhiteMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf7f5f0,
        roughness: 0.24,
        metalness: 0.02,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
      })
    );

    const frostedGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.0,
        transmission: 0.78,
        thickness: 0.75,
        ior: 1.46,
        iridescence: 0.45,
        iridescenceIOR: 1.32,
        transparent: true,
        opacity: 0.88,
      })
    );

    const subtleTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6e1d8,
        roughness: 0.35,
        metalness: 0.08,
        clearcoat: 0.4,
      })
    );

    // ---------------- 1. CENTRAL TRANSACTION ANALYSIS CHAMBER (RIGHT-UPPER FOCUS) ----------------
    const chamberGroup = new THREE.Group();
    chamberGroup.position.set(2.35, 0.3, -0.9);
    sculpture.add(chamberGroup);

    // Sculpted ceramic housing base
    const basePlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.18, 1.32, 1.55, 48)),
      ceramicWhiteMat
    );
    basePlinth.position.y = -0.78;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    chamberGroup.add(basePlinth);

    // Metallic bevel collar ring
    const collarRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.18, 0.085, 20, 64)),
      subtleTrimMat
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.02;
    collarRing.castShadow = true;
    chamberGroup.add(collarRing);

    // Translucent frosted glass intake chute rising upward
    const intakeTube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.06, 1.06, 3.6, 48, 1, true)),
      frostedGlassMat
    );
    intakeTube.position.y = 1.82;
    chamberGroup.add(intakeTube);

    // Luminous Risk Analyzer Core Ring (shifts hue subtly with filter)
    const irisCoreMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x23479e,
        emissive: 0x23479e,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        iridescence: 0.85,
      })
    );
    const irisRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.84, 0.055, 16, 64)),
      irisCoreMat
    );
    irisRing.rotation.x = Math.PI / 2;
    irisRing.position.y = 0.08;
    chamberGroup.add(irisRing);

    // Right-side tactile physical studio switches (matching hardware switch details)
    const switchSpecs = [
      { y: 0.02, color: 0x157a57 },
      { y: -0.45, color: 0xb46914 },
      { y: -0.92, color: 0xc63636 },
    ];
    switchSpecs.forEach((sw) => {
      const mount = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 24)),
        ceramicWhiteMat
      );
      mount.rotation.z = Math.PI / 2;
      mount.position.set(1.22, sw.y, 0.25);
      mount.castShadow = true;
      chamberGroup.add(mount);

      const cap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.105, 18, 18)),
        trackMat(
          new THREE.MeshPhysicalMaterial({
            color: sw.color,
            roughness: 0.18,
            clearcoat: 0.9,
          })
        )
      );
      cap.position.set(1.34, sw.y, 0.25);
      chamberGroup.add(cap);
    });

    // ---------------- 2. SWEEPING WHITE SCULPTED TRACK + TRANSLUCENT DIVERGENCE CHUTE ----------------
    // Primary sweeping S-curve track (from chamber egress toward front-left)
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.35, 3.4, -0.9),
      new THREE.Vector3(2.35, 0.75, -0.9),
      new THREE.Vector3(1.85, -0.78, -0.3),
      new THREE.Vector3(0.45, -1.25, 0.85),
      new THREE.Vector3(-1.35, -0.72, 1.45),
      new THREE.Vector3(-3.35, -1.32, 2.35),
      new THREE.Vector3(-5.1, -1.78, 3.0),
    ]);

    // Elevated bifurcating divergence path (separating suspicious & blocked tokens outward)
    const divergeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.35, 2.8, -0.9),
      new THREE.Vector3(2.1, 0.45, -0.7),
      new THREE.Vector3(1.15, 0.05, 0.15),
      new THREE.Vector3(-0.4, 0.55, 0.45),
      new THREE.Vector3(-2.1, 0.75, -0.15),
      new THREE.Vector3(-3.7, 0.45, -0.8),
    ]);

    // Extruded U-Channel Track Bed along mainCurve
    const trackShape = new THREE.Shape();
    trackShape.moveTo(-0.56, 0.22);
    trackShape.lineTo(-0.44, 0.22);
    trackShape.lineTo(-0.40, -0.05);
    trackShape.lineTo(0.40, -0.05);
    trackShape.lineTo(0.44, 0.22);
    trackShape.lineTo(0.56, 0.22);
    trackShape.lineTo(0.54, -0.24);
    trackShape.lineTo(-0.54, -0.24);
    trackShape.closePath();

    // Build smooth ribbon along lower settlement half of mainCurve (from chamber port onward)
    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.2, -0.85, -0.55),
      new THREE.Vector3(0.7, -1.32, 0.65),
      new THREE.Vector3(-1.35, -0.78, 1.4),
      new THREE.Vector3(-3.35, -1.38, 2.3),
      new THREE.Vector3(-5.25, -1.85, 3.05),
    ]);

    const mainBedGeo = trackGeo(new THREE.TubeGeometry(lowerCurve, 84, 0.38, 16, false));
    mainBedGeo.scale(1, 0.36, 1.25);
    const mainBed = new THREE.Mesh(mainBedGeo, ceramicWhiteMat);
    mainBed.position.y = -0.82;
    mainBed.castShadow = true;
    mainBed.receiveShadow = true;
    sculpture.add(mainBed);

    // Translucent glass guide rails flanking the white sculpted channel
    const buildOffsetRail = (curve: THREE.CatmullRomCurve3, zShift: number, yShift: number, radius = 0.055) => {
      const pts = curve.getPoints(48).map((p) => new THREE.Vector3(p.x, p.y + yShift, p.z + zShift));
      const railCurve = new THREE.CatmullRomCurve3(pts);
      const railGeo = trackGeo(new THREE.TubeGeometry(railCurve, 64, radius, 12, false));
      const rail = new THREE.Mesh(railGeo, frostedGlassMat);
      rail.castShadow = true;
      sculpture.add(rail);
    };
    buildOffsetRail(lowerCurve, 0.34, 0.16, 0.06);
    buildOffsetRail(lowerCurve, -0.34, 0.16, 0.06);

    // Frosted glass elevated inspection chute (divergeCurve)
    const divergeChuteGeo = trackGeo(new THREE.TubeGeometry(divergeCurve, 64, 0.11, 14, false));
    const divergeChute = new THREE.Mesh(divergeChuteGeo, frostedGlassMat);
    divergeChute.castShadow = true;
    sculpture.add(divergeChute);

    // ---------------- 3. IRIDESCENT STANDING PAYMENT DISC TOKENS ----------------
    const tokens: TokenItem[] = [];
    const createToken = (
      kind: TokenKind,
      curve: THREE.CatmullRomCurve3,
      startT: number,
      speed: number,
      accentHex: number,
      radius = 0.42
    ) => {
      const grp = new THREE.Group();

      const discMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: accentHex,
          roughness: 0.14,
          metalness: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          iridescence: 0.92,
          iridescenceIOR: 1.42,
          transparent: true,
          opacity: 0.95,
        })
      );

      // Thick beveled disc coin
      const coinMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(radius, radius, 0.11, 36)),
        discMat
      );
      coinMesh.rotation.x = Math.PI / 2;
      coinMesh.castShadow = true;
      grp.add(coinMesh);

      // Inner crisp ceramic inlay ring (looks tactile & studio crafted)
      const inlayMesh = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(radius * 0.54, 0.025, 12, 32)),
        ceramicWhiteMat
      );
      inlayMesh.position.z = 0.058;
      grp.add(inlayMesh);

      const inlayBack = inlayMesh.clone();
      inlayBack.position.z = -0.058;
      grp.add(inlayBack);

      sculpture.add(grp);
      tokens.push({
        kind,
        curve,
        group: grp,
        discMat,
        t: startT,
        speed,
        wobblePhase: startT * Math.PI * 2,
      });
    };

    // Approved tokens gliding cleanly along primary sculpted porcelain channel
    createToken('approve', mainCurve, 0.24, 0.0014, 0x2c8c69, 0.44);
    createToken('approve', mainCurve, 0.48, 0.0014, 0x2c5ba8, 0.46);
    createToken('approve', mainCurve, 0.72, 0.0014, 0x2c8c69, 0.48);
    createToken('approve', mainCurve, 0.91, 0.0014, 0x1e6b52, 0.48);

    // Suspicious & blocked tokens diverted smoothly through upper frosted-glass chute
    createToken('review', divergeCurve, 0.36, 0.0011, 0xc77e28, 0.36);
    createToken('block', divergeCurve, 0.62, 0.0012, 0xc63636, 0.38);
    createToken('block', divergeCurve, 0.86, 0.0012, 0xc63636, 0.39);

    // Subtle pointer camera parallax
    let targetCamX = baseCam.x;
    let targetCamY = baseCam.y;
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      targetCamX = baseCam.x + nx * 0.65;
      targetCamY = baseCam.y + ny * 0.35;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 760;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let rafId = 0;
    let timePhase = 0;
    const tangent = new THREE.Vector3();

    const syncFilterVisuals = () => {
      const f = filterRef.current;
      const targetCoreHex =
        f === 'blocked' ? 0xc63636 : f === 'suspicious' ? 0xb46914 : 0x23479e;
      irisCoreMat.color.lerp(new THREE.Color(targetCoreHex), 0.08);
      irisCoreMat.emissive.lerp(new THREE.Color(targetCoreHex), 0.08);

      for (const tk of tokens) {
        const match =
          f === 'all' ||
          (f === 'suspicious' && tk.kind === 'review') ||
          (f === 'blocked' && tk.kind === 'block');
        const targetOp = match ? 0.96 : 0.24;
        tk.discMat.opacity += (targetOp - tk.discMat.opacity) * 0.08;
        const targetScale = match && f !== 'all' ? 1.12 : 1.0;
        const curS = tk.group.scale.x;
        tk.group.scale.setScalar(curS + (targetScale - curS) * 0.08);
      }
    };

    const renderScene = () => {
      syncFilterVisuals();
      if (!prefersReducedMotion && !pausedRef.current) {
        timePhase += 0.015;
        camera.position.x += (targetCamX - camera.position.x) * 0.04;
        camera.position.y += (targetCamY - camera.position.y) * 0.04;
        camera.lookAt(0.2, 0.25, 0);
      }

      for (const tk of tokens) {
        if (!prefersReducedMotion && !pausedRef.current) {
          tk.t = (tk.t + tk.speed) % 1;
        }
        const pos = tk.curve.getPointAt(tk.t);
        tk.curve.getTangentAt(tk.t, tangent);
        tk.group.position.copy(pos);
        tk.group.position.y += 0.36;
        // Align standing disc edge smoothly along track direction
        const angleY = Math.atan2(tangent.x, tangent.z) + Math.PI / 2;
        tk.group.rotation.y = angleY;
        tk.group.rotation.z = Math.sin(timePhase + tk.wobblePhase) * 0.08;
      }

      renderer?.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderScene();
    } else {
      const tick = () => {
        rafId = requestAnimationFrame(tick);
        renderScene();
      };
      tick();
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
      envTarget.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <StaticStudioFallback flowFilter={flowFilter} />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      aria-label="3D studio payment risk intelligence sculpture showing transaction tokens passing through a risk-analysis chamber"
    />
  );
};
