(function() {
  // Ensure Three.js is loaded
  if (typeof THREE === 'undefined') {
    console.error('Three.js is not loaded.');
    return;
  }

  // --- Select DOM elements ---
  const container = document.querySelector('.hero-three');
  const canvas = document.getElementById('heroCanvas');
  if (!container || !canvas) return;

  // --- Performance & Device Settings ---
  const isMobile = window.innerWidth < 768;
  const particleCount = isMobile ? 600 : 1800;
  const nodeCount = isMobile ? 20 : 35; // Data nodes for connections
  const maxLines = isMobile ? 80 : 180;
  const floaterCount = isMobile ? 6 : 12;

  // --- Initial dimensions ---
  let width = container.clientWidth;
  let height = container.clientHeight;

  // --- Three.js Setup ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.z = 6.2;

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // --- Lighting ---
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.15);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
  dirLight.position.set(5, 5, 4);
  scene.add(dirLight);

  // Group for the main AI Core (tilts with mouse)
  const coreGroup = new THREE.Group();
  scene.add(coreGroup);

  // Group for background elements (subtle tilt)
  const backgroundGroup = new THREE.Group();
  scene.add(backgroundGroup);

  // --- Inner Energy Core ---
  const coreGeometry = new THREE.SphereGeometry(0.48, 32, 32);
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: 0xff9d4d,
    transparent: true,
    opacity: 0.95
  });
  const energyCore = new THREE.Mesh(coreGeometry, coreMaterial);
  coreGroup.add(energyCore);

  // Point Light inside the energy core
  const pointLight = new THREE.PointLight(0xff9d4d, 2.2, 8);
  energyCore.add(pointLight);

  // Soft glow texture generation
  function createGlowTexture() {
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const ctx = glowCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 157, 77, 1)');
    grad.addColorStop(0.2, 'rgba(255, 157, 77, 0.7)');
    grad.addColorStop(0.5, 'rgba(255, 157, 77, 0.15)');
    grad.addColorStop(1, 'rgba(255, 157, 77, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(glowCanvas);
  }

  const glowSpriteMaterial = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.8
  });
  const glowSprite = new THREE.Sprite(glowSpriteMaterial);
  glowSprite.scale.set(1.9, 1.9, 1.0);
  energyCore.add(glowSprite);

  // --- Transparent Outer Wireframe Sphere ---
  const wireGeometry = new THREE.SphereGeometry(1.7, 22, 22);
  const wireMaterial = new THREE.MeshPhongMaterial({
    color: 0xff9d4d,
    emissive: 0x16130f,
    specular: 0xffffff,
    shininess: 40,
    wireframe: true,
    transparent: true,
    opacity: 0.22
  });
  const wireframeSphere = new THREE.Mesh(wireGeometry, wireMaterial);
  coreGroup.add(wireframeSphere);

  // --- Dynamic Particle Texture ---
  function createParticleTexture() {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16;
    pCanvas.height = 16;
    const ctx = pCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    return new THREE.CanvasTexture(pCanvas);
  }
  const particleTexture = createParticleTexture();

  // --- Orbiting Particles Setup ---
  const particlesGeometry = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(particleCount * 3);
  const particleColors = new Float32Array(particleCount * 3);

  const particleData = [];

  // Accent colors
  const colorOrange = new THREE.Color(0xff9d4d);
  const colorWhite = new THREE.Color(0xece4d6);

  for (let i = 0; i < particleCount; i++) {
    // Distance from center
    const radius = 1.0 + Math.random() * 1.5;
    const speed = (0.12 + Math.random() * 0.28) * (Math.random() > 0.5 ? 1 : -1);
    const theta = Math.acos((Math.random() * 2) - 1); // inclination angle
    const phi = Math.random() * Math.PI * 2;          // azimuth angle
    const angleOffset = Math.random() * Math.PI * 2;

    particleData.push({
      radius: radius,
      speed: speed,
      theta: theta,
      phi: phi,
      angleOffset: angleOffset,
      currentX: 0,
      currentY: 0,
      currentZ: 0,
      explodeVX: 0,
      explodeVY: 0,
      explodeVZ: 0,
      explodeEndX: 0,
      explodeEndY: 0,
      explodeEndZ: 0
    });

    // Assign color
    const isOrange = Math.random() > 0.35;
    const c = isOrange ? colorOrange : colorWhite;
    particleColors[i * 3] = c.r;
    particleColors[i * 3 + 1] = c.g;
    particleColors[i * 3 + 2] = c.b;
  }

  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  particlesGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

  const particlesMaterial = new THREE.PointsMaterial({
    size: isMobile ? 0.05 : 0.075,
    map: particleTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const particleSystem = new THREE.Points(particlesGeometry, particlesMaterial);
  coreGroup.add(particleSystem);

  // --- Connection Network Data Nodes ---
  const nodeData = [];
  for (let i = 0; i < nodeCount; i++) {
    const radius = 1.0 + Math.random() * 1.4;
    const speed = (0.15 + Math.random() * 0.25) * (Math.random() > 0.5 ? 1 : -1);
    const theta = Math.acos((Math.random() * 2) - 1);
    const phi = Math.random() * Math.PI * 2;
    const angleOffset = Math.random() * Math.PI * 2;

    nodeData.push({
      radius: radius,
      speed: speed,
      theta: theta,
      phi: phi,
      angleOffset: angleOffset,
      x: 0,
      y: 0,
      z: 0,
      explodeVX: 0,
      explodeVY: 0,
      explodeVZ: 0,
      explodeEndX: 0,
      explodeEndY: 0,
      explodeEndZ: 0
    });
  }

  // Preallocated buffer for connections (Lines)
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = new Float32Array(maxLines * 2 * 3);
  const lineColors = new Float32Array(maxLines * 2 * 3);

  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

  const lineMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const lineSegments = new THREE.LineSegments(lineGeometry, lineMaterial);
  coreGroup.add(lineSegments);

  // --- Traveling Light Pulses ---
  const activePulses = [];
  const maxPulses = isMobile ? 3 : 7;
  const pulseGeometry = new THREE.SphereGeometry(0.024, 8, 8);
  const pulseMaterial = new THREE.MeshBasicMaterial({
    color: 0xff9d4d,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });

  // Pre-create pulse meshes
  for (let i = 0; i < maxPulses; i++) {
    const pMesh = new THREE.Mesh(pulseGeometry, pulseMaterial);
    pMesh.visible = false;
    coreGroup.add(pMesh);
    activePulses.push({
      mesh: pMesh,
      active: false,
      nodeA: 0,
      nodeB: 0,
      progress: 0,
      speed: 0
    });
  }

  // --- Floating Geometries ---
  const floaters = [];
  const geometries = [
    new THREE.BoxGeometry(0.12, 0.12, 0.12),
    new THREE.ConeGeometry(0.08, 0.16, 3),
    new THREE.CylinderGeometry(0.08, 0.08, 0.04, 6) // Hexagon look
  ];

  const floaterMatOrange = new THREE.MeshPhongMaterial({
    color: 0xff9d4d,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
    shininess: 30
  });

  const floaterMatWhite = new THREE.MeshPhongMaterial({
    color: 0xece4d6,
    wireframe: true,
    transparent: true,
    opacity: 0.25,
    shininess: 20
  });

  for (let i = 0; i < floaterCount; i++) {
    const geom = geometries[Math.floor(Math.random() * geometries.length)];
    const mat = Math.random() > 0.4 ? floaterMatOrange : floaterMatWhite;
    const mesh = new THREE.Mesh(geom, mat);

    const radius = 1.1 + Math.random() * 1.2;
    const speed = (0.1 + Math.random() * 0.2) * (Math.random() > 0.5 ? 1 : -1);
    const theta = Math.random() * Math.PI;
    const phi = Math.random() * Math.PI * 2;
    const angleOffset = Math.random() * Math.PI * 2;

    const rotSpeedX = (Math.random() - 0.5) * 1.5;
    const rotSpeedY = (Math.random() - 0.5) * 1.5;
    const rotSpeedZ = (Math.random() - 0.5) * 1.5;

    mesh.position.set(0, 0, 0);
    coreGroup.add(mesh);

    floaters.push({
      mesh: mesh,
      radius: radius,
      speed: speed,
      theta: theta,
      phi: phi,
      angleOffset: angleOffset,
      rotSpeedX: rotSpeedX,
      rotSpeedY: rotSpeedY,
      rotSpeedZ: rotSpeedZ,
      explodeVX: 0,
      explodeVY: 0,
      explodeVZ: 0,
      explodeEndX: 0,
      explodeEndY: 0,
      explodeEndZ: 0
    });
  }

  // --- Background Grid ---
  const gridHelper = new THREE.GridHelper(26, 26, 0x2b241b, 0x16130f);
  gridHelper.position.set(0, -2.4, -4.5);
  gridHelper.rotation.x = Math.PI * 0.35;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.15;
  backgroundGroup.add(gridHelper);

  // --- Background Dust Particles ---
  const dustGeometry = new THREE.BufferGeometry();
  const dustCount = isMobile ? 100 : 250;
  const dustPositions = new Float32Array(dustCount * 3);

  const dustData = [];
  for (let i = 0; i < dustCount; i++) {
    const x = (Math.random() - 0.5) * 8;
    const y = (Math.random() - 0.5) * 8;
    const z = -6.0 - Math.random() * 4.0;
    const driftSpeed = 0.08 + Math.random() * 0.18;

    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;

    dustData.push({
      x: x,
      y: y,
      z: z,
      speed: driftSpeed
    });
  }

  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMaterial = new THREE.PointsMaterial({
    size: 0.045,
    map: particleTexture,
    color: 0xff9d4d,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const dustSystem = new THREE.Points(dustGeometry, dustMaterial);
  backgroundGroup.add(dustSystem);

  // --- Interactivity States ---
  let mouseX = 0;
  let mouseY = 0;
  let targetRotationX = 0;
  let targetRotationY = 0;

  let isHovered = false;
  let hoverFactor = 0.0; // Lerps from 0 to 1

  // Animation phase states
  let isExploding = false;
  let isReforming = false;
  let explosionElapsed = 0.0;
  let reformElapsed = 0.0;
  const transitionDuration = 1.0; // 1 second

  // --- Mouse & Resize Event Handlers ---
  window.addEventListener('mousemove', function(e) {
    // Normalise mouse position
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(e.clientY / window.innerHeight) * 2 - 1;
  });

  container.addEventListener('mouseenter', function() {
    isHovered = true;
  });

  container.addEventListener('mouseleave', function() {
    isHovered = false;
  });

  container.addEventListener('click', function() {
    if (isExploding || isReforming) return;

    // Trigger explosion
    isExploding = true;
    explosionElapsed = 0.0;

    // Capture particle positions and define explosion velocities
    const posAttr = particlesGeometry.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const pz = posAttr.getZ(i);

      particleData[i].explodeStartX = px;
      particleData[i].explodeStartY = py;
      particleData[i].explodeStartZ = pz;

      // Radially outwards vector + random scatter
      const vec = new THREE.Vector3(px, py, pz).normalize();
      const speed = 2.4 + Math.random() * 2.8;
      particleData[i].explodeVX = (vec.x + (Math.random() - 0.5) * 0.4) * speed;
      particleData[i].explodeVY = (vec.y + (Math.random() - 0.5) * 0.4) * speed;
      particleData[i].explodeVZ = (vec.z + (Math.random() - 0.5) * 0.4) * speed;
    }

    // Capture node positions and velocities
    for (let i = 0; i < nodeCount; i++) {
      const nd = nodeData[i];
      nd.explodeStartX = nd.x;
      nd.explodeStartY = nd.y;
      nd.explodeStartZ = nd.z;

      const vec = new THREE.Vector3(nd.x, nd.y, nd.z).normalize();
      const speed = 2.0 + Math.random() * 2.2;
      nd.explodeVX = (vec.x + (Math.random() - 0.5) * 0.3) * speed;
      nd.explodeVY = (vec.y + (Math.random() - 0.5) * 0.3) * speed;
      nd.explodeVZ = (vec.z + (Math.random() - 0.5) * 0.3) * speed;
    }

    // Capture floaters positions and velocities
    for (let i = 0; i < floaterCount; i++) {
      const fl = floaters[i];
      const px = fl.mesh.position.x;
      const py = fl.mesh.position.y;
      const pz = fl.mesh.position.z;

      fl.explodeStartX = px;
      fl.explodeStartY = py;
      fl.explodeStartZ = pz;

      const vec = new THREE.Vector3(px, py, pz).normalize();
      const speed = 1.8 + Math.random() * 2.0;
      fl.explodeVX = (vec.x + (Math.random() - 0.5) * 0.2) * speed;
      fl.explodeVY = (vec.y + (Math.random() - 0.5) * 0.2) * speed;
      fl.explodeVZ = (vec.z + (Math.random() - 0.5) * 0.2) * speed;
    }

    // Reset pulses during explosion
    activePulses.forEach(pulse => {
      pulse.active = false;
      pulse.mesh.visible = false;
    });
  });

  window.addEventListener('resize', function() {
    width = container.clientWidth;
    height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  });

  // --- Visibility API for CPU optimization ---
  let isTabActive = true;
  document.addEventListener('visibilitychange', function() {
    isTabActive = !document.hidden;
    if (isTabActive) {
      lastTime = performance.now();
      animate();
    }
  });

  // --- Cubic Easing ---
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // --- Render/Animation Loop ---
  let lastTime = performance.now();
  let virtualTime = 0;

  function animate() {
    if (!isTabActive) return;
    requestAnimationFrame(animate);

    const now = performance.now();
    const dt = Math.max((now - lastTime) / 1000, 0.001); // seconds elapsed
    lastTime = now;

    // Smooth hover state transition
    const targetHover = isHovered ? 1.0 : 0.0;
    hoverFactor += (targetHover - hoverFactor) * 0.08;

    // Modulate speed of idle breathing & orbiting
    const orbitSpeedMultiplier = 1.0 + hoverFactor * 1.4;
    virtualTime += dt * orbitSpeedMultiplier;

    // --- Mouse Parallax Lerping ---
    targetRotationY = mouseX * 0.28;
    targetRotationX = mouseY * 0.20;

    coreGroup.rotation.y += (targetRotationY - coreGroup.rotation.y) * 0.06;
    coreGroup.rotation.x += (targetRotationX - coreGroup.rotation.x) * 0.06;

    // Background moves less for elegant depth parallax
    backgroundGroup.rotation.y += (mouseX * 0.06 - backgroundGroup.rotation.y) * 0.05;
    backgroundGroup.rotation.x += (mouseY * 0.04 - backgroundGroup.rotation.x) * 0.05;

    // --- Breathing Energy Core ---
    // Core scales up and points light brightens when hovered or breathing
    const breath = Math.sin(virtualTime * 2.2) * 0.04;
    let coreScale = 1.0 + breath;
    let lightIntensity = 2.2 + breath * 10;
    let coreOpacity = 0.95;

    if (isExploding) {
      const progress = explosionElapsed / transitionDuration;
      coreScale = (1.0 + progress * 0.6) * (1.0 - progress);
      lightIntensity = 2.2 * (1.0 - progress);
      coreOpacity = 0.95 * (1.0 - progress);
    } else if (isReforming) {
      const progress = reformElapsed / transitionDuration;
      const ease = easeInOutCubic(progress);
      coreScale = ease;
      lightIntensity = 2.2 * ease;
      coreOpacity = 0.95 * ease;
    } else {
      // Normal state with hover influence
      coreScale += hoverFactor * 0.25;
      lightIntensity += hoverFactor * 2.5;
    }

    energyCore.scale.set(coreScale, coreScale, coreScale);
    pointLight.intensity = lightIntensity;
    coreMaterial.opacity = coreOpacity;
    glowSpriteMaterial.opacity = coreOpacity * 0.8;

    // --- Wireframe Sphere ---
    // Rotates continuously; scales and fades on click
    let wireScale = 1.0;
    let wireOpacity = 0.22 + hoverFactor * 0.22;

    wireframeSphere.rotation.y += dt * 0.08 * orbitSpeedMultiplier;
    wireframeSphere.rotation.x += dt * 0.05 * orbitSpeedMultiplier;

    if (isExploding) {
      const progress = explosionElapsed / transitionDuration;
      wireScale = 1.0 + progress * 1.5;
      wireOpacity = (0.22 + hoverFactor * 0.22) * (1.0 - progress);
    } else if (isReforming) {
      const progress = reformElapsed / transitionDuration;
      const ease = easeInOutCubic(progress);
      wireScale = 2.5 - ease * 1.5;
      wireOpacity = (0.22 + hoverFactor * 0.22) * ease;
    }

    wireframeSphere.scale.set(wireScale, wireScale, wireScale);
    wireMaterial.opacity = wireOpacity;

    // --- Handle Phases ---
    if (isExploding) {
      explosionElapsed += dt;
      if (explosionElapsed >= transitionDuration) {
        isExploding = false;
        isReforming = true;
        reformElapsed = 0.0;

        // Freeze particle positions at explosion end to reform from
        const posAttr = particlesGeometry.attributes.position;
        for (let i = 0; i < particleCount; i++) {
          particleData[i].explodeEndX = posAttr.getX(i);
          particleData[i].explodeEndY = posAttr.getY(i);
          particleData[i].explodeEndZ = posAttr.getZ(i);
        }

        // Freeze nodes and floaters
        for (let i = 0; i < nodeCount; i++) {
          const nd = nodeData[i];
          nd.explodeEndX = nd.x;
          nd.explodeEndY = nd.y;
          nd.explodeEndZ = nd.z;
        }

        for (let i = 0; i < floaterCount; i++) {
          const fl = floaters[i];
          fl.explodeEndX = fl.mesh.position.x;
          fl.explodeEndY = fl.mesh.position.y;
          fl.explodeEndZ = fl.mesh.position.z;
        }
      }
    } else if (isReforming) {
      reformElapsed += dt;
      if (reformElapsed >= transitionDuration) {
        isReforming = false;
      }
    }

    // --- Calculate Particle Positions ---
    const posAttr = particlesGeometry.attributes.position;
    const spreadMultiplier = 1.0 + hoverFactor * 0.26;

    for (let i = 0; i < particleCount; i++) {
      const pd = particleData[i];

      // 1. Calculate ideal orbit position for current time
      const angle = pd.angleOffset + virtualTime * pd.speed;
      const targetRad = pd.radius * spreadMultiplier;
      const orbitX = targetRad * Math.cos(angle) * Math.sin(pd.theta);
      const orbitY = targetRad * Math.sin(angle) * Math.sin(pd.theta) * Math.cos(pd.phi);
      const orbitZ = targetRad * Math.cos(angle) * Math.cos(pd.theta) * Math.sin(pd.phi);

      let px, py, pz;

      if (isExploding) {
        // Free flight with drag
        const t = explosionElapsed;
        px = pd.explodeStartX + pd.explodeVX * t * (1.0 - t * 0.35);
        py = pd.explodeStartY + pd.explodeVY * t * (1.0 - t * 0.35);
        pz = pd.explodeStartZ + pd.explodeVZ * t * (1.0 - t * 0.35);
      } else if (isReforming) {
        // Smoothly transition from explosion end coordinates to active orbit
        const progress = reformElapsed / transitionDuration;
        const ease = easeInOutCubic(progress);
        px = pd.explodeEndX * (1.0 - ease) + orbitX * ease;
        py = pd.explodeEndY * (1.0 - ease) + orbitY * ease;
        pz = pd.explodeEndZ * (1.0 - ease) + orbitZ * ease;
      } else {
        // Pure orbit
        px = orbitX;
        py = orbitY;
        pz = orbitZ;
      }

      posAttr.setXYZ(i, px, py, pz);
      pd.currentX = px;
      pd.currentY = py;
      pd.currentZ = pz;
    }
    posAttr.needsUpdate = true;

    // --- Calculate Data Node Positions ---
    for (let i = 0; i < nodeCount; i++) {
      const nd = nodeData[i];

      const angle = nd.angleOffset + virtualTime * nd.speed;
      const targetRad = nd.radius * spreadMultiplier;
      const orbitX = targetRad * Math.cos(angle) * Math.sin(nd.theta);
      const orbitY = targetRad * Math.sin(angle) * Math.sin(nd.theta) * Math.cos(nd.phi);
      const orbitZ = targetRad * Math.cos(angle) * Math.cos(nd.theta) * Math.sin(nd.phi);

      if (isExploding) {
        const t = explosionElapsed;
        nd.x = nd.explodeStartX + nd.explodeVX * t * (1.0 - t * 0.3);
        nd.y = nd.explodeStartY + nd.explodeVY * t * (1.0 - t * 0.3);
        nd.z = nd.explodeStartZ + nd.explodeVZ * t * (1.0 - t * 0.3);
      } else if (isReforming) {
        const progress = reformElapsed / transitionDuration;
        const ease = easeInOutCubic(progress);
        nd.x = nd.explodeEndX * (1.0 - ease) + orbitX * ease;
        nd.y = nd.explodeEndY * (1.0 - ease) + orbitY * ease;
        nd.z = nd.explodeEndZ * (1.0 - ease) + orbitZ * ease;
      } else {
        nd.x = orbitX;
        nd.y = orbitY;
        nd.z = orbitZ;
      }
    }

    // --- Update Dynamic Connections (Network Grid) ---
    const linePosAttr = lineGeometry.attributes.position;
    const lineColAttr = lineGeometry.attributes.color;
    let lineIdx = 0;
    const maxDist = 1.35 * spreadMultiplier;
    let activeConnections = [];

    // Reset lines if exploding or reforming is in early stages
    const showLines = !isExploding && (!isReforming || reformElapsed > 0.45);
    const lineOpacityFactor = isReforming ? easeInOutCubic((reformElapsed - 0.45) / 0.55) : (1.0 - hoverFactor * 0.2); // slight modulation

    if (showLines) {
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          if (lineIdx >= maxLines) break;

          const nA = nodeData[i];
          const nB = nodeData[j];
          const dx = nA.x - nB.x;
          const dy = nA.y - nB.y;
          const dz = nA.z - nB.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < maxDist) {
            activeConnections.push({ a: i, b: j });

            const idx = lineIdx * 2;
            linePosAttr.setXYZ(idx, nA.x, nA.y, nA.z);
            linePosAttr.setXYZ(idx + 1, nB.x, nB.y, nB.z);

            // Lines brighten on hover; fade out near max distance
            const alpha = (1.0 - dist / maxDist) * (0.24 + hoverFactor * 0.38) * lineOpacityFactor;
            
            // Render beautiful orange glow color on line vertices
            lineColAttr.setXYZ(idx, colorOrange.r * alpha, colorOrange.g * alpha, colorOrange.b * alpha);
            lineColAttr.setXYZ(idx + 1, colorOrange.r * alpha, colorOrange.g * alpha, colorOrange.b * alpha);

            lineIdx++;
          }
        }
      }
    }

    linePosAttr.needsUpdate = true;
    lineColAttr.needsUpdate = true;
    lineGeometry.setDrawRange(0, lineIdx * 2);

    // --- Handle Light Pulses Spawning & Movement ---
    if (showLines && activeConnections.length > 0) {
      activePulses.forEach(pulse => {
        if (!pulse.active) {
          // Roll to spawn a traveling light pulse (low probability per frame)
          if (Math.random() < 0.02) {
            const conn = activeConnections[Math.floor(Math.random() * activeConnections.length)];
            pulse.active = true;
            pulse.nodeA = conn.a;
            pulse.nodeB = conn.b;
            pulse.progress = 0.0;
            pulse.speed = 0.7 + Math.random() * 0.9;
            pulse.mesh.visible = true;
          }
        }
      });
    }

    activePulses.forEach(pulse => {
      if (pulse.active) {
        pulse.progress += dt * pulse.speed;
        if (pulse.progress >= 1.0) {
          pulse.active = false;
          pulse.mesh.visible = false;
        } else {
          // Update pulse position vector by lerping between its endpoints
          const nA = nodeData[pulse.nodeA];
          const nB = nodeData[pulse.nodeB];
          pulse.mesh.position.set(
            nA.x + (nB.x - nA.x) * pulse.progress,
            nA.y + (nB.y - nA.y) * pulse.progress,
            nA.z + (nB.z - nA.z) * pulse.progress
          );
          // Pulse brightness peaks in middle, fades out at ends
          const peak = 1.0 - Math.abs(pulse.progress - 0.5) * 2;
          pulseMaterial.opacity = peak * 0.95 * lineOpacityFactor;
        }
      }
    });

    // --- Floating Geometries Animation ---
    for (let i = 0; i < floaterCount; i++) {
      const fl = floaters[i];

      const angle = fl.angleOffset + virtualTime * fl.speed;
      const targetRad = fl.radius * spreadMultiplier;
      const orbitX = targetRad * Math.cos(angle) * Math.sin(fl.theta);
      const orbitY = targetRad * Math.sin(angle) * Math.sin(fl.theta) * Math.cos(fl.phi);
      const orbitZ = targetRad * Math.cos(angle) * Math.cos(fl.theta) * Math.sin(fl.phi);

      let px, py, pz;

      if (isExploding) {
        const t = explosionElapsed;
        px = fl.explodeStartX + fl.explodeVX * t * (1.0 - t * 0.25);
        py = fl.explodeStartY + fl.explodeVY * t * (1.0 - t * 0.25);
        pz = fl.explodeStartZ + fl.explodeVZ * t * (1.0 - t * 0.25);

        // Spin crazy on explosion
        fl.mesh.rotation.x += dt * fl.rotSpeedX * 5.0;
        fl.mesh.rotation.y += dt * fl.rotSpeedY * 5.0;
        fl.mesh.rotation.z += dt * fl.rotSpeedZ * 5.0;
      } else if (isReforming) {
        const progress = reformElapsed / transitionDuration;
        const ease = easeInOutCubic(progress);
        px = fl.explodeEndX * (1.0 - ease) + orbitX * ease;
        py = fl.explodeEndY * (1.0 - ease) + orbitY * ease;
        pz = fl.explodeEndZ * (1.0 - ease) + orbitZ * ease;

        fl.mesh.rotation.x += dt * fl.rotSpeedX * (1.0 + (1.0 - ease) * 4.0);
        fl.mesh.rotation.y += dt * fl.rotSpeedY * (1.0 + (1.0 - ease) * 4.0);
        fl.mesh.rotation.z += dt * fl.rotSpeedZ * (1.0 + (1.0 - ease) * 4.0);
      } else {
        px = orbitX;
        py = orbitY;
        pz = orbitZ;

        // Slow idle spin
        fl.mesh.rotation.x += dt * fl.rotSpeedX;
        fl.mesh.rotation.y += dt * fl.rotSpeedY;
        fl.mesh.rotation.z += dt * fl.rotSpeedZ;
      }

      fl.mesh.position.set(px, py, pz);
    }

    // --- Background Dust Drift ---
    const dustPosAttr = dustGeometry.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      const dd = dustData[i];
      // Drift upwards slowly
      dd.y += dt * dd.speed;
      if (dd.y > 6.0) {
        dd.y = -6.0; // Reset to bottom
      }
      dustPosAttr.setY(i, dd.y);
    }
    dustPosAttr.needsUpdate = true;

    // Render Scene
    renderer.render(scene, camera);
  }

  // --- Start animation loop ---
  animate();
})();
