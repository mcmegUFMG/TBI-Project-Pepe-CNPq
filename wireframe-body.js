/**
 * Interactive 3D Z-Anatomy Human Phantom (TBI Scientific Visualization)
 * - Skin contour + 12 TBI Organs at Risk (OARs) derived from Z-Anatomy (CC BY-SA 4.0) /
 *   BodyParts3D (DBCLS, CC BY-SA 2.1 Japan).
 * - Indexed GPU BufferGeometry with quad-preserving surface edges.
 * - Floating Layers menu, X-ray skin dimming when organs are active, Fullscreen mode,
 *   and interactive/automatic volumetric dosimetric scan slice.
 */
(function () {
  "use strict";

  const panel = document.getElementById("wireframe-panel");
  const canvas = document.getElementById("wireframe-canvas");
  const stage = document.getElementById("wireframe-stage");
  const angleHud = document.getElementById("hud-angle");

  const btnLayers = document.getElementById("toggle-layers-menu");
  const layersPopover = document.getElementById("layers-popover");
  const btnCloseLayers = document.getElementById("close-layers-menu");
  const btnShowAll = document.getElementById("layers-show-all");
  const btnSkinOnly = document.getElementById("layers-skin-only");
  const layerCheckboxes = document.querySelectorAll('input[type="checkbox"][data-layer]');

  const btnAuto = document.getElementById("toggle-autorotate");
  const btnScan = document.getElementById("toggle-scan");
  const btnPickOrigin = document.getElementById("toggle-pick-origin");
  const pickOriginBanner = document.getElementById("pick-origin-banner");
  const btnReset = document.getElementById("reset-camera");
  const btnFullscreen = document.getElementById("toggle-fullscreen");
  const scanSliderWrap = document.getElementById("scan-slider-wrap");
  const scanHeightSlider = document.getElementById("scan-height-slider");
  const scanAutoBtn = document.getElementById("scan-auto-btn");
  const presetButtons = document.querySelectorAll(".preset-btn");

  if (!canvas || !stage) return;

  function decodeB64Bytes(b64) {
    const bin = window.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function decodeMeshData(entry) {
    if (!entry) return null;
    const vBytes = decodeB64Bytes(entry.vB64);
    const i16 = new Int16Array(vBytes.buffer);
    const positions = new Float32Array(i16.length);
    const invQuant = 1.0 / entry.quant;
    for (let i = 0; i < i16.length; i++) {
      positions[i] = i16[i] * invQuant;
    }

    const eBytes = decodeB64Bytes(entry.eB64);
    const edgeIndices = new Uint16Array(eBytes.buffer);

    let triIndices = null;
    if (entry.tB64) {
      const tBytes = decodeB64Bytes(entry.tB64);
      triIndices = new Uint16Array(tBytes.buffer);
    }

    return { positions, edgeIndices, triIndices };
  }

  const rawData = window.Z_ANATOMY_DATA || {};
  const decoded = {};
  Object.keys(rawData).forEach((k) => {
    decoded[k] = decodeMeshData(rawData[k]);
  });

  if (!decoded.body) return;

  const ORGAN_SPECS = [
    { key: "lungs",       color: 0xf59e0b, css: "rgba(245, 158, 11, 0.72)",  opacity: 0.70 },
    { key: "kidneys",     color: 0x34d399, css: "rgba(52, 211, 153, 0.78)",  opacity: 0.76 },
    { key: "lenses",      color: 0xfacc15, css: "rgba(250, 204, 21, 0.92)",  opacity: 0.95 },
    { key: "heart",       color: 0xf43f5e, css: "rgba(244, 63, 94, 0.76)",   opacity: 0.74 },
    { key: "liver",       color: 0x10b981, css: "rgba(16, 185, 129, 0.72)",  opacity: 0.70 },
    { key: "brain",       color: 0xc084fc, css: "rgba(192, 132, 252, 0.76)", opacity: 0.72 },
    { key: "thyroid",     color: 0xfb923c, css: "rgba(251, 146, 60, 0.90)",  opacity: 0.90 },
    { key: "gi",          color: 0xa3e635, css: "rgba(163, 230, 53, 0.68)",  opacity: 0.65 },
    { key: "spinal_cord", color: 0x818cf8, css: "rgba(129, 140, 248, 0.80)", opacity: 0.80 },
    { key: "gonads",      color: 0xf472b6, css: "rgba(244, 114, 182, 0.90)", opacity: 0.90 },
    { key: "bladder",     color: 0x2dd4bf, css: "rgba(45, 212, 191, 0.80)",  opacity: 0.80 },
    { key: "skeleton",    color: 0x93c5fd, css: "rgba(147, 197, 253, 0.38)", opacity: 0.34 }
  ];

  // ========================================================================
  // Primary Renderer: Three.js WebGL + OrbitControls
  // ========================================================================
  if (typeof window.THREE !== "undefined") {
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(1.45, 0.25, 5.55);

    let controls = null;
    if (typeof THREE.OrbitControls === "function") {
      controls = new THREE.OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.panSpeed = 0.85;
      controls.minDistance = 0.7;
      controls.maxDistance = 15.0;
      controls.target.set(0, 0.02, 0);
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.95;
    }

    const phantomGroup = new THREE.Group();
    scene.add(phantomGroup);

    // 1. Skin Geometry
    const bodyWireGeo = new THREE.BufferGeometry();
    bodyWireGeo.setAttribute("position", new THREE.BufferAttribute(decoded.body.positions, 3));
    bodyWireGeo.setIndex(new THREE.BufferAttribute(decoded.body.edgeIndices, 1));

    const bodyBackMat = new THREE.LineBasicMaterial({
      color: 0x0c5f82,
      transparent: true,
      opacity: 0.22,
      depthTest: true,
      depthWrite: false
    });
    const bodyBackLines = new THREE.LineSegments(bodyWireGeo, bodyBackMat);
    bodyBackLines.renderOrder = 0;
    phantomGroup.add(bodyBackLines);

    // 2. All 12 TBI Internal Organs (default hidden until toggled in Camadas menu)
    const organLinesMap = {};
    ORGAN_SPECS.forEach((spec) => {
      const data = decoded[spec.key];
      if (!data) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
      geo.setIndex(new THREE.BufferAttribute(data.edgeIndices, 1));
      const mat = new THREE.LineBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
        depthTest: false,
        depthWrite: false
      });
      const lines = new THREE.LineSegments(geo, mat);
      lines.visible = false;
      lines.renderOrder = 0;
      phantomGroup.add(lines);
      organLinesMap[spec.key] = lines;
    });

    // 3. Invisible Skin Depth Hull
    let hullMesh = null;
    if (decoded.body.triIndices) {
      const hullGeo = new THREE.BufferGeometry();
      hullGeo.setAttribute("position", new THREE.BufferAttribute(decoded.body.positions, 3));
      hullGeo.setIndex(new THREE.BufferAttribute(decoded.body.triIndices, 1));
      const hullMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: true,
        side: THREE.DoubleSide
      });
      hullMesh = new THREE.Mesh(hullGeo, hullMat);
      hullMesh.renderOrder = 1;
      phantomGroup.add(hullMesh);
    }

    // 4. Crisp Front Skin Wireframe
    const bodyFrontMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.88,
      depthTest: true,
      depthWrite: false
    });
    const bodyFrontLines = new THREE.LineSegments(bodyWireGeo, bodyFrontMat);
    bodyFrontLines.renderOrder = 2;
    phantomGroup.add(bodyFrontLines);

    // 5. Active Cross-Section Highlight on Body Wireframe
    const scanContourUniforms = { uScanY: { value: 0.0 } };
    const scanContourMat = new THREE.ShaderMaterial({
      uniforms: scanContourUniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        "varying float vWorldY;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorldY = wp.y;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uScanY;",
        "varying float vWorldY;",
        "void main() {",
        "  float d = abs(vWorldY - uScanY);",
        "  float band = exp(-d * d * 95.0);",
        "  if (band < 0.025) discard;",
        "  vec3 cyan = vec3(0.15, 0.88, 1.00);",
        "  vec3 gold = vec3(0.98, 0.80, 0.18);",
        "  vec3 col = mix(cyan, gold, pow(band, 1.6));",
        "  gl_FragColor = vec4(col, band * 0.92);",
        "}"
      ].join("\n")
    });
    const scanContourLines = new THREE.LineSegments(bodyWireGeo, scanContourMat);
    scanContourLines.renderOrder = 3;
    phantomGroup.add(scanContourLines);

    // Coordinate Reference Grids
    const bottomGrid = new THREE.GridHelper(3.2, 16, 0x38bdf8, 0x164e63);
    bottomGrid.position.y = -1.66;
    bottomGrid.material.transparent = true;
    bottomGrid.material.opacity = 0.32;
    bottomGrid.material.depthWrite = false;
    bottomGrid.renderOrder = 2;
    scene.add(bottomGrid);

    const topGrid = new THREE.GridHelper(2.2, 10, 0x38bdf8, 0x164e63);
    topGrid.position.y = 1.86;
    topGrid.material.transparent = true;
    topGrid.material.opacity = 0.12;
    topGrid.material.depthWrite = false;
    topGrid.renderOrder = 2;
    scene.add(topGrid);

    // 6. Volumetric Dosimetric Scan Slice
    const scanGroup = new THREE.Group();
    const sliceGeo = new THREE.PlaneGeometry(2.1, 2.1);
    sliceGeo.rotateX(-Math.PI / 2);
    const sliceMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0.0 } },
      vertexShader: [
        "varying vec2 vUv;",
        "void main() {",
        "  vUv = uv;",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "varying vec2 vUv;",
        "void main() {",
        "  vec2 p = (vUv - 0.5) * 2.0;",
        "  float r = length(p);",
        "  float boxEdge = max(abs(p.x), abs(p.y));",
        "  if (boxEdge > 1.0) discard;",
        "  vec2 gf = abs(fract(p * 6.0 - 0.5) - 0.5);",
        "  float gridLine = 1.0 - smoothstep(0.0, 0.045, min(gf.x, gf.y));",
        "  float crossX = smoothstep(0.012, 0.0, abs(p.x));",
        "  float crossY = smoothstep(0.012, 0.0, abs(p.y));",
        "  float crosshair = max(crossX, crossY) * 0.45;",
        "  float ring1 = smoothstep(0.015, 0.0, abs(r - 0.35)) * 0.45;",
        "  float ring2 = smoothstep(0.015, 0.0, abs(r - 0.68)) * 0.35;",
        "  float radialFade = smoothstep(1.0, 0.15, boxEdge);",
        "  float coreGlow = exp(-r * r * 3.8) * 0.16;",
        "  float borderGlow = smoothstep(0.95, 1.0, boxEdge) * 0.35;",
        "  float alpha = (coreGlow + gridLine * 0.07 + crosshair + ring1 + ring2 + borderGlow) * radialFade;",
        "  vec3 cyan = vec3(0.18, 0.84, 1.00);",
        "  vec3 gold = vec3(0.96, 0.76, 0.16);",
        "  vec3 col = mix(cyan, gold, clamp(borderGlow * 1.4 + ring1 * 0.6, 0.0, 1.0));",
        "  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.55));",
        "}"
      ].join("\n")
    });
    const scanPlane = new THREE.Mesh(sliceGeo, sliceMat);
    scanPlane.renderOrder = 4;
    scanGroup.add(scanPlane);

    const halfF = 1.05;
    const framePts = new Float32Array([
      -halfF, 0, -halfF,  halfF, 0, -halfF,
       halfF, 0, -halfF,  halfF, 0,  halfF,
       halfF, 0,  halfF, -halfF, 0,  halfF,
      -halfF, 0,  halfF, -halfF, 0, -halfF
    ]);
    const frameGeo = new THREE.BufferGeometry();
    frameGeo.setAttribute("position", new THREE.BufferAttribute(framePts, 3));
    const frameMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const scanFrame = new THREE.LineSegments(frameGeo, frameMat);
    scanFrame.renderOrder = 4;
    scanGroup.add(scanFrame);

    const tick = 0.16;
    const cornerPts = new Float32Array([
      -halfF, 0, -halfF, -halfF + tick, 0, -halfF,  -halfF, 0, -halfF, -halfF, 0, -halfF + tick,
       halfF, 0, -halfF,  halfF - tick, 0, -halfF,   halfF, 0, -halfF,  halfF, 0, -halfF + tick,
       halfF, 0,  halfF,  halfF - tick, 0,  halfF,   halfF, 0,  halfF,  halfF, 0,  halfF - tick,
      -halfF, 0,  halfF, -halfF + tick, 0,  halfF,  -halfF, 0,  halfF, -halfF, 0,  halfF - tick
    ]);
    const cornerGeo = new THREE.BufferGeometry();
    cornerGeo.setAttribute("position", new THREE.BufferAttribute(cornerPts, 3));
    const cornerMat = new THREE.LineBasicMaterial({
      color: 0xeab308,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    const cornerTicks = new THREE.LineSegments(cornerGeo, cornerMat);
    cornerTicks.renderOrder = 4;
    scanGroup.add(cornerTicks);
    scene.add(scanGroup);

    const SCAN_SWEEP_SPEED = 0.48;
    let scanEnabled = true;
    let scanAutoSweep = true;
    let manualScanY = 0.0;
    let sweepElapsed = 0.0;

    // 7. Custom Rotation/Zoom Origin Marker + Raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.params.Line.threshold = 0.055;

    const originMarker = new THREE.Group();
    const axisLen = 0.11;
    const crossPts = new Float32Array([
      -axisLen, 0, 0,  axisLen, 0, 0,
      0, -axisLen, 0,  0, axisLen, 0,
      0, 0, -axisLen,  0, 0, axisLen
    ]);
    const crossGeo = new THREE.BufferGeometry();
    crossGeo.setAttribute("position", new THREE.BufferAttribute(crossPts, 3));
    const crossMat = new THREE.LineBasicMaterial({
      color: 0xeab308,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false
    });
    const crossLines = new THREE.LineSegments(crossGeo, crossMat);
    crossLines.renderOrder = 6;
    originMarker.add(crossLines);

    const dotGeo = new THREE.OctahedronGeometry(0.022, 0);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      depthTest: false,
      depthWrite: false
    });
    const dotMesh = new THREE.Mesh(dotGeo, dotMat);
    dotMesh.renderOrder = 6;
    originMarker.add(dotMesh);

    originMarker.visible = false;
    scene.add(originMarker);

    let pickOriginMode = false;
    let originLerpActive = false;
    const targetDest = new THREE.Vector3(0, 0.02, 0);

    function setPickOriginMode(active) {
      pickOriginMode = active;
      stage.classList.toggle("is-picking", active);
      if (btnPickOrigin) btnPickOrigin.classList.toggle("active", active);
      if (pickOriginBanner) pickOriginBanner.classList.toggle("hidden", !active);
    }

    if (btnPickOrigin) {
      btnPickOrigin.addEventListener("click", () => {
        setPickOriginMode(!pickOriginMode);
      });
    }

    let downX = 0;
    let downY = 0;
    canvas.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    canvas.addEventListener("pointerup", (e) => {
      if (!pickOriginMode || e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);

      let hitPoint = null;
      const visibleOrgans = Object.values(organLinesMap).filter((l) => l.visible);
      if (visibleOrgans.length > 0) {
        const organHits = raycaster.intersectObjects(visibleOrgans, false);
        if (organHits.length > 0) {
          hitPoint = organHits[0].point.clone();
        }
      }

      if (!hitPoint && hullMesh && hullMesh.visible) {
        const skinHits = raycaster.intersectObject(hullMesh, false);
        if (skinHits.length > 0) {
          hitPoint = skinHits[0].point.clone();
        }
      }

      if (hitPoint) {
        originMarker.position.copy(hitPoint);
        originMarker.visible = true;
        targetDest.copy(hitPoint);
        originLerpActive = true;
        setPickOriginMode(false);
      }
    });

    function syncLayersState() {
      let showSkin = true;
      let anyOrganVisible = false;

      layerCheckboxes.forEach((cb) => {
        const key = cb.dataset.layer;
        if (key === "body") {
          showSkin = cb.checked;
        } else if (organLinesMap[key]) {
          organLinesMap[key].visible = cb.checked;
          if (cb.checked) anyOrganVisible = true;
        }
      });

      bodyBackLines.visible = showSkin;
      bodyFrontLines.visible = showSkin;
      if (hullMesh) hullMesh.visible = showSkin;
      scanContourLines.visible = showSkin && scanEnabled;

      // X-ray skin dimming whenever internal TBI organs are enabled
      bodyFrontMat.opacity = anyOrganVisible ? 0.38 : 0.88;
      bodyBackMat.opacity = anyOrganVisible ? 0.12 : 0.22;

      if (btnLayers) {
        btnLayers.classList.toggle("active", anyOrganVisible || (layersPopover && !layersPopover.classList.contains("hidden")));
      }
    }

    if (btnLayers && layersPopover) {
      btnLayers.addEventListener("click", () => {
        const open = layersPopover.classList.toggle("hidden") === false;
        btnLayers.setAttribute("aria-expanded", String(open));
        syncLayersState();
      });
    }

    if (btnCloseLayers && layersPopover) {
      btnCloseLayers.addEventListener("click", () => {
        layersPopover.classList.add("hidden");
        if (btnLayers) btnLayers.setAttribute("aria-expanded", "false");
        syncLayersState();
      });
    }

    layerCheckboxes.forEach((cb) => {
      cb.addEventListener("change", syncLayersState);
    });

    if (btnShowAll) {
      btnShowAll.addEventListener("click", () => {
        layerCheckboxes.forEach((cb) => { cb.checked = true; });
        syncLayersState();
      });
    }

    if (btnSkinOnly) {
      btnSkinOnly.addEventListener("click", () => {
        layerCheckboxes.forEach((cb) => {
          cb.checked = cb.dataset.layer === "body";
        });
        syncLayersState();
      });
    }

    function resize() {
      const width = stage.clientWidth || 480;
      const height = stage.clientHeight || 480;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    resize();
    window.addEventListener("resize", resize);

    function toggleFullscreen(forceState) {
      if (!panel) return;
      const next = typeof forceState === "boolean" ? forceState : !panel.classList.contains("is-fullscreen");
      panel.classList.toggle("is-fullscreen", next);
      document.body.style.overflow = next ? "hidden" : "";
      if (btnFullscreen) btnFullscreen.classList.toggle("active", next);
      requestAnimationFrame(resize);
      setTimeout(resize, 60);
    }

    if (btnFullscreen) {
      btnFullscreen.addEventListener("click", () => toggleFullscreen());
    }

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (pickOriginMode) {
          setPickOriginMode(false);
          return;
        }
        if (panel && panel.classList.contains("is-fullscreen")) {
          toggleFullscreen(false);
        }
      }
    });

    const presets = {
      front: { pos: [0, 0.04, 5.55], target: [0, 0.02, 0] },
      side: { pos: [5.55, 0.04, 0], target: [0, 0.02, 0] },
      back: { pos: [0, 0.04, -5.55], target: [0, 0.02, 0] },
      iso: { pos: [1.45, 0.25, 5.55], target: [0, 0.02, 0] }
    };

    function applyCameraPreset(key, resetOrigin) {
      const p = presets[key] || presets.iso;
      if (!controls) {
        camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
        return;
      }

      if (!resetOrigin && originMarker.visible) {
        const dist = camera.position.distanceTo(controls.target);
        const dir = new THREE.Vector3(p.pos[0], p.pos[1] - p.target[1], p.pos[2]).normalize();
        camera.position.copy(targetDest).addScaledVector(dir, dist);
        controls.target.copy(targetDest);
        originLerpActive = false;
        controls.update();
        return;
      }

      originLerpActive = false;
      targetDest.set(p.target[0], p.target[1], p.target[2]);
      camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
      controls.target.set(p.target[0], p.target[1], p.target[2]);
      controls.update();
    }

    presetButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (controls && btn.dataset.view !== "iso") {
          controls.autoRotate = false;
          if (btnAuto) btnAuto.classList.remove("active");
        }
        applyCameraPreset(btn.dataset.view);
      });
    });

    if (btnAuto) {
      btnAuto.addEventListener("click", () => {
        if (!controls) return;
        controls.autoRotate = !controls.autoRotate;
        btnAuto.classList.toggle("active", controls.autoRotate);
      });
    }

    if (btnScan) {
      btnScan.addEventListener("click", () => {
        scanEnabled = !scanEnabled;
        scanGroup.visible = scanEnabled;
        if (scanSliderWrap) scanSliderWrap.classList.toggle("hidden", !scanEnabled);
        btnScan.classList.toggle("active", scanEnabled);
        syncLayersState();
      });
    }

    if (scanHeightSlider) {
      scanHeightSlider.addEventListener("input", () => {
        scanAutoSweep = false;
        manualScanY = Number(scanHeightSlider.value) / 100.0;
        if (scanAutoBtn) scanAutoBtn.classList.remove("active");
        if (!scanEnabled) {
          scanEnabled = true;
          scanGroup.visible = true;
          if (btnScan) btnScan.classList.add("active");
          syncLayersState();
        }
      });
    }

    if (scanAutoBtn) {
      scanAutoBtn.addEventListener("click", () => {
        scanAutoSweep = !scanAutoSweep;
        if (scanAutoSweep) {
          const clamped = Math.max(-1.0, Math.min(1.0, manualScanY / 1.6));
          sweepElapsed = Math.asin(clamped) / SCAN_SWEEP_SPEED;
        } else {
          manualScanY = scanGroup.position.y;
        }
        scanAutoBtn.classList.toggle("active", scanAutoSweep);
      });
    }

    if (btnReset) {
      btnReset.addEventListener("click", () => {
        originMarker.visible = false;
        setPickOriginMode(false);
        applyCameraPreset("iso", true);
        if (controls) {
          controls.autoRotate = true;
          if (btnAuto) btnAuto.classList.add("active");
        }
      });
    }

    syncLayersState();

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;

      if (scanEnabled) {
        let scanY = manualScanY;
        if (scanAutoSweep) {
          sweepElapsed += dt;
          scanY = Math.sin(sweepElapsed * SCAN_SWEEP_SPEED) * 1.60;
          manualScanY = scanY;
          if (scanHeightSlider) {
            scanHeightSlider.value = String(Math.round(scanY * 100));
          }
        }

        scanGroup.position.y = scanY;
        scanContourUniforms.uScanY.value = scanY;
        sliceMat.uniforms.uTime.value = t;
      }

      if (originMarker.visible) {
        originMarker.rotation.y = t * 1.4;
      }

      if (controls) {
        if (originLerpActive) {
          controls.target.lerp(targetDest, 0.18);
          if (controls.target.distanceTo(targetDest) < 0.002) {
            controls.target.copy(targetDest);
            originLerpActive = false;
          }
        }
        controls.update();
      } else {
        phantomGroup.rotation.y += 0.006;
      }

      if (angleHud) {
        const az = Math.round(((Math.atan2(camera.position.x, camera.position.z) * 180) / Math.PI + 360) % 360);
        const horiz = Math.hypot(camera.position.x, camera.position.z);
        const el = Math.round((Math.atan2(camera.position.y, horiz) * 180) / Math.PI);
        const zCm = Math.round(((scanGroup.position.y + 1.64) / 3.28) * 171);
        const zTag = scanEnabled ? `Z: ${String(Math.max(0, Math.min(171, zCm))).padStart(3, "0")} cm · ` : "";
        angleHud.textContent = `${zTag}AZ: ${String(az).padStart(3, "0")}° · EL: ${el >= 0 ? "+" : ""}${el}°`;
      }

      renderer.render(scene, camera);
    }

    animate();
    return;
  }

  // ========================================================================
  // Fallback Software 3D Canvas Renderer (if Three.js CDN is unreachable)
  // ========================================================================
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let yaw = 0.3;
  let pitch = 0.08;
  let autoRotate = true;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener("pointerup", () => (dragging = false));
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    pitch = Math.max(-0.8, Math.min(0.8, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  if (btnLayers && layersPopover) {
    btnLayers.addEventListener("click", () => layersPopover.classList.toggle("hidden"));
  }
  if (btnCloseLayers && layersPopover) {
    btnCloseLayers.addEventListener("click", () => layersPopover.classList.add("hidden"));
  }
  if (btnShowAll) {
    btnShowAll.addEventListener("click", () => layerCheckboxes.forEach((cb) => { cb.checked = true; }));
  }
  if (btnSkinOnly) {
    btnSkinOnly.addEventListener("click", () => layerCheckboxes.forEach((cb) => { cb.checked = cb.dataset.layer === "body"; }));
  }
  if (btnFullscreen && panel) {
    btnFullscreen.addEventListener("click", () => panel.classList.toggle("is-fullscreen"));
  }
  if (btnAuto) {
    btnAuto.addEventListener("click", () => {
      autoRotate = !autoRotate;
      btnAuto.classList.toggle("active", autoRotate);
    });
  }
  if (btnReset) {
    btnReset.addEventListener("click", () => {
      yaw = 0.3;
      pitch = 0.08;
      autoRotate = true;
      if (btnAuto) btnAuto.classList.add("active");
    });
  }

  function drawIndexedEdges(positions, edges, strokeStyle, cosY, sinY, cosP, sinP, scale, cx, cy) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i] * 3;
      const b = edges[i + 1] * 3;
      const x1 = positions[a], y1 = positions[a + 1], z1 = positions[a + 2];
      const x2 = positions[b], y2 = positions[b + 1], z2 = positions[b + 2];

      const rx1 = x1 * cosY - z1 * sinY;
      const rz1 = x1 * sinY + z1 * cosY;
      const ry1 = y1 * cosP - rz1 * sinP;
      const fz1 = y1 * sinP + rz1 * cosP;

      const rx2 = x2 * cosY - z2 * sinY;
      const rz2 = x2 * sinY + z2 * cosY;
      const ry2 = y2 * cosP - rz2 * sinP;
      const fz2 = y2 * sinP + rz2 * cosP;

      const p1 = 4.6 / (4.6 - fz1);
      const p2 = 4.6 / (4.6 - fz2);

      ctx.moveTo(cx + rx1 * scale * p1, cy - ry1 * scale * p1);
      ctx.lineTo(cx + rx2 * scale * p2, cy - ry2 * scale * p2);
    }
    ctx.stroke();
  }

  function renderFallback() {
    const w = (canvas.width = stage.clientWidth || 480);
    const h = (canvas.height = stage.clientHeight || 480);
    ctx.clearRect(0, 0, w, h);

    if (autoRotate && !dragging) yaw += 0.008;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const scale = Math.min(w, h) * 0.25;
    const cx = w / 2;
    const cy = h * 0.51;

    const activeLayers = new Set();
    layerCheckboxes.forEach((cb) => { if (cb.checked) activeLayers.add(cb.dataset.layer); });

    ORGAN_SPECS.forEach((spec) => {
      if (activeLayers.has(spec.key) && decoded[spec.key]) {
        drawIndexedEdges(decoded[spec.key].positions, decoded[spec.key].edgeIndices, spec.css, cosY, sinY, cosP, sinP, scale, cx, cy);
      }
    });

    if (activeLayers.has("body")) {
      const alpha = activeLayers.size > 1 ? 0.35 : 0.62;
      drawIndexedEdges(decoded.body.positions, decoded.body.edgeIndices, `rgba(34, 211, 238, ${alpha})`, cosY, sinY, cosP, sinP, scale, cx, cy);
    }

    requestAnimationFrame(renderFallback);
  }

  renderFallback();
})();
