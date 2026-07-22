(function() {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // --- Device & Performance Settings ---
  const isMobile = window.innerWidth < 768;
  const globalParticleCount = isMobile ? 40 : 100;
  const dotGridSpacing = 80;

  // --- DOM Elements Reference ---
  const elHero = document.getElementById('hero');
  const elTerminal = document.getElementById('terminal');
  const elAbout = document.getElementById('about');
  const elSkills = document.getElementById('skills');
  const elExperience = document.getElementById('experience');
  const elProjects = document.getElementById('projects');
  const elContact = document.querySelector('#contact .panel');

  // --- Dimensions ---
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  // --- Interactive Coordinates (with Lerp) ---
  let mouseX = 0, mouseY = 0;
  let mouseLerpX = 0, mouseLerpY = 0;
  let scrollY = window.scrollY;
  let scrollLerpY = window.scrollY;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) - 0.5; // -0.5 to 0.5
    mouseY = (e.clientY / window.innerHeight) - 0.5; // -0.5 to 0.5
  });

  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
  });

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // --- Offscreen Noise Canvas (Faint Digital Grain Optimization) ---
  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = 128;
  noiseCanvas.height = 128;
  const noiseCtx = noiseCanvas.getContext('2d');
  const noiseImgData = noiseCtx.createImageData(128, 128);
  const noiseData = noiseImgData.data;
  for (let i = 0; i < noiseData.length; i += 4) {
    const val = Math.floor(Math.random() * 12); // Very dim noise
    noiseData[i] = val;
    noiseData[i + 1] = val;
    noiseData[i + 2] = val;
    noiseData[i + 3] = 8; // ~3% opacity
  }
  noiseCtx.putImageData(noiseImgData, 0, 0);
  const noisePattern = ctx.createPattern(noiseCanvas, 'repeat');

  // --- Data Pools (Preallocated to prevent garbage collection hits) ---

  // 1. Global Particles (Drifting Stars / Soft Orange Dust)
  const globalParticles = [];
  for (let i = 0; i < globalParticleCount; i++) {
    globalParticles.push({
      x: Math.random() * width,
      y: Math.random() * 5000, // Virtual page height span
      size: 0.8 + Math.random() * 1.5,
      speedX: (Math.random() - 0.5) * 12, // px per minute
      speedY: (10 + Math.random() * 25), // px per minute
      depth: 0.15 + Math.random() * 0.85, // scroll parallax depth
      color: Math.random() > 0.4 ? 'rgba(255, 157, 77, 0.22)' : 'rgba(255, 255, 255, 0.18)'
    });
  }

  // 2. Terminal Section: Floating Binary Digits
  const terminalBinaries = [];
  const terminalBinaryCount = isMobile ? 8 : 22;
  for (let i = 0; i < terminalBinaryCount; i++) {
    terminalBinaries.push({
      localXPercent: 0.05 + Math.random() * 0.9,
      localY: Math.random() * 400,
      speed: 15 + Math.random() * 30, // px per second
      val: Math.random() > 0.5 ? '1' : '0',
      opacity: 0.02 + Math.random() * 0.045
    });
  }

  // 3. About Section: Swirling micro-particles
  const aboutParticles = [];
  const aboutParticleCount = isMobile ? 10 : 25;
  for (let i = 0; i < aboutParticleCount; i++) {
    aboutParticles.push({
      angle: Math.random() * Math.PI * 2,
      radius: 80 + Math.random() * 220,
      speed: 0.08 + Math.random() * 0.15,
      size: 0.7 + Math.random() * 1.2,
      color: Math.random() > 0.5 ? 'rgba(255, 157, 77, 0.16)' : 'rgba(255, 255, 255, 0.12)'
    });
  }

  // 4. Skills Section: Floating programming symbols
  const skillsSymbols = [];
  const symbolsArray = ['<>', '{}', '[]', '()', ';', '&&', '||'];
  const skillsSymbolsCount = isMobile ? 4 : 8;
  for (let i = 0; i < skillsSymbolsCount; i++) {
    skillsSymbols.push({
      localXPercent: 0.1 + Math.random() * 0.8,
      localY: Math.random() * 300,
      vx: (Math.random() - 0.5) * 8, // speed px/sec
      vy: -(8 + Math.random() * 12), // floating up px/sec
      text: symbolsArray[Math.floor(Math.random() * symbolsArray.length)],
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.25,
      opacity: 0.025 + Math.random() * 0.035
    });
  }

  // 5. Experience Section: Horizontal data busses & traveling pulses
  const experienceBusCount = 3;
  const experiencePulses = [];
  const experiencePulseCount = isMobile ? 2 : 4;
  for (let i = 0; i < experiencePulseCount; i++) {
    experiencePulses.push({
      busIndex: Math.floor(Math.random() * experienceBusCount),
      xPercent: Math.random(),
      speed: 0.08 + Math.random() * 0.14,
      active: true
    });
  }

  // 6. Projects Section: Local connected particle network
  const projectParticles = [];
  const projectParticleCount = isMobile ? 8 : 16;
  for (let i = 0; i < projectParticleCount; i++) {
    projectParticles.push({
      localX: Math.random() * width,
      localY: Math.random() * 400,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 16
    });
  }

  // 7. Contact Section: Orbiting nodes around the panel
  const contactNodes = [];
  const contactNodeCount = 3;
  for (let i = 0; i < contactNodeCount; i++) {
    contactNodes.push({
      angleOffset: (i * Math.PI * 2) / contactNodeCount,
      speed: 0.25 + i * 0.08,
      orbitScaleX: 1.06 + i * 0.04,
      orbitScaleY: 1.15 + i * 0.06,
      color: i === 0 ? 'rgba(255, 157, 77, 0.4)' : 'rgba(255, 255, 255, 0.25)'
    });
  }

  // --- Visibility API Optimization ---
  let isTabActive = true;
  document.addEventListener('visibilitychange', () => {
    isTabActive = !document.hidden;
    if (isTabActive) {
      lastTime = performance.now();
      animate();
    }
  });

  // --- Main Animation Loop ---
  let lastTime = performance.now();

  function animate() {
    if (!isTabActive) return;
    requestAnimationFrame(animate);

    const now = performance.now();
    const dt = Math.max((now - lastTime) / 1000, 0.001); // delta time in seconds
    lastTime = now;

    // Clear Canvas
    ctx.clearRect(0, 0, width, height);

    // Smooth Interpolations (Lerping)
    mouseLerpX += (mouseX - mouseLerpX) * 0.06;
    mouseLerpY += (mouseY - mouseLerpY) * 0.06;
    scrollLerpY += (scrollY - scrollLerpY) * 0.06;

    const scrollPercent = scrollY / Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);

    // ==========================================
    // 1. SCROLL-BASED GLOW SYSTEM (Background Glows)
    // ==========================================
    // Smoothly shift glow coordinates based on scroll percent
    const glowAX = width * 0.2 + mouseLerpX * 60;
    const glowAY = height * 0.35 + (scrollPercent * 0.45 * height) + mouseLerpY * 60;
    const glowARad = Math.min(width, height) * 0.65;

    const glowBX = width * 0.75 + mouseLerpX * 40;
    const glowBY = height * 0.2 + (scrollPercent * 0.65 * height) + mouseLerpY * 40;
    const glowBRad = Math.min(width, height) * 0.5;

    // Draw Glow A (Accent Orange)
    const gradA = ctx.createRadialGradient(glowAX, glowAY, 0, glowAX, glowAY, glowARad);
    gradA.addColorStop(0, 'rgba(255, 157, 77, 0.075)');
    gradA.addColorStop(0.5, 'rgba(255, 157, 77, 0.015)');
    gradA.addColorStop(1, 'rgba(255, 157, 77, 0)');
    ctx.fillStyle = gradA;
    ctx.fillRect(0, 0, width, height);

    // Draw Glow B (Deep Red-Orange)
    const gradB = ctx.createRadialGradient(glowBX, glowBY, 0, glowBX, glowBY, glowBRad);
    gradB.addColorStop(0, 'rgba(226, 87, 47, 0.045)');
    gradB.addColorStop(0.6, 'rgba(226, 87, 47, 0.008)');
    gradB.addColorStop(1, 'rgba(226, 87, 47, 0)');
    ctx.fillStyle = gradB;
    ctx.fillRect(0, 0, width, height);

    // ==========================================
    // 2. VERY SUBTLE GRID PATTERN (Parallax)
    // ==========================================
    ctx.fillStyle = 'rgba(255, 157, 77, 0.03)';
    const gridOffsetX = Math.round(-(mouseLerpX * 22)) % dotGridSpacing;
    // Parallax scroll on grid
    const gridOffsetY = Math.round(-(scrollLerpY * 0.22 + mouseLerpY * 18)) % dotGridSpacing;

    for (let x = gridOffsetX; x < width; x += dotGridSpacing) {
      for (let y = gridOffsetY; y < height; y += dotGridSpacing) {
        ctx.fillRect(x, y, 1.2, 1.2); // Tiny dot
      }
    }

    // ==========================================
    // 3. GLOBAL DRIFTING STARS & DUST (Parallax)
    // ==========================================
    for (let i = 0; i < globalParticleCount; i++) {
      const p = globalParticles[i];

      // Update positions
      p.x += (p.speedX / 60) * dt;
      p.y += (p.speedY / 60) * dt;

      // Wrap-around boundaries
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = 5000;
      if (p.y > 5000) p.y = 0;

      // Render coordinates with parallax factoring
      const renderX = p.x - mouseLerpX * p.depth * 38;
      // Scroll parallax: deeper particles scroll slower
      const renderY = (p.y - scrollLerpY * p.depth) % (height + 100) - 50;

      if (renderY > -10 && renderY < height + 10) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(renderX, renderY, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ==========================================
    // 4. FAINT DIGITAL NOISE OVERLAY
    // ==========================================
    ctx.save();
    // Shift origin randomly to simulate flickering phosphor noise grain cheaply
    ctx.translate(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128));
    ctx.fillStyle = noisePattern;
    ctx.fillRect(-128, -128, width + 128, height + 128);
    ctx.restore();

    // ==========================================
    // 5. SECTION-SPECIFIC VISUAL EFFECTS
    // ==========================================

    // --- TERMINAL SECTION (Floating Binaries) ---
    if (elTerminal && rectVisible(elTerminal)) {
      const rect = elTerminal.getBoundingClientRect();
      ctx.fillStyle = 'rgba(255, 157, 77, 0.1)';
      ctx.font = '11px "JetBrains Mono", monospace';
      
      for (let i = 0; i < terminalBinaries.length; i++) {
        const tb = terminalBinaries[i];
        
        // Update local Y (float upwards)
        tb.localY -= tb.speed * dt;
        if (tb.localY < 0) {
          tb.localY = rect.height + 20;
          tb.val = Math.random() > 0.5 ? '1' : '0';
        }

        // Keep digits to the left and right of the terminal box to maintain text contrast
        const marginWidth = width * 0.16;
        const screenX = tb.localXPercent < 0.5 
          ? tb.localXPercent * marginWidth 
          : width - (1.0 - tb.localXPercent) * marginWidth;

        const screenY = rect.top + tb.localY;

        if (screenY > 0 && screenY < height) {
          ctx.fillStyle = `rgba(255, 157, 77, ${tb.opacity})`;
          ctx.fillText(tb.val, screenX, screenY);
        }
      }
    }

    // --- ABOUT SECTION (Swirling Micro-Particles & Local Grid) ---
    if (elAbout && rectVisible(elAbout)) {
      const rect = elAbout.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      // Draw extremely faint localGrid centered behind About panel
      ctx.strokeStyle = 'rgba(255, 157, 77, 0.015)';
      ctx.lineWidth = 1;
      const gridCount = 6;
      for (let i = -gridCount; i <= gridCount; i++) {
        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(cx - 300, cy + i * 40);
        ctx.lineTo(cx + 300, cy + i * 40);
        ctx.stroke();

        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(cx + i * 40, cy - 200);
        ctx.lineTo(cx + i * 40, cy + 200);
        ctx.stroke();
      }

      // Draw swirling micro-particles
      for (let i = 0; i < aboutParticleCount; i++) {
        const ap = aboutParticles[i];
        ap.angle += ap.speed * dt;
        
        const px = cx + ap.radius * Math.cos(ap.angle);
        const py = cy + ap.radius * 0.7 * Math.sin(ap.angle); // Elliptical swirl

        if (px > 0 && px < width && py > 0 && py < height) {
          ctx.fillStyle = ap.color;
          ctx.beginPath();
          ctx.arc(px, py, ap.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // --- SKILLS SECTION (Floating Programming Symbols) ---
    if (elSkills && rectVisible(elSkills)) {
      const rect = elSkills.getBoundingClientRect();
      ctx.font = '15px "JetBrains Mono", monospace';

      for (let i = 0; i < skillsSymbols.length; i++) {
        const sym = skillsSymbols[i];

        // Update physics
        sym.localY += sym.vy * dt;
        // Apply slight horizontal wave
        const waveOffset = Math.sin(lastTime * 0.001 + i) * 15;
        const screenX = sym.localXPercent * width + waveOffset;
        const screenY = rect.top + sym.localY;

        sym.rot += sym.rotSpeed * dt;

        // Reset if float out of section bounding height
        if (sym.localY < -40) {
          sym.localY = rect.height + 20;
          sym.localXPercent = 0.15 + Math.random() * 0.7;
        }

        if (screenY > 0 && screenY < height) {
          ctx.save();
          ctx.translate(screenX, screenY);
          ctx.rotate(sym.rot);
          ctx.fillStyle = `rgba(255, 157, 77, ${sym.opacity})`;
          ctx.fillText(sym.text, -8, 5);
          ctx.restore();
        }
      }
    }

    // --- EXPERIENCE SECTION (Animated Data Flow Lines) ---
    if (elExperience && rectVisible(elExperience)) {
      const rect = elExperience.getBoundingClientRect();

      // Bus line heights relative to section
      const busHeights = [
        rect.top + rect.height * 0.25,
        rect.top + rect.height * 0.52,
        rect.top + rect.height * 0.78
      ];

      // Draw faint bus lines spanning width of page
      ctx.strokeStyle = 'rgba(255, 157, 77, 0.022)';
      ctx.lineWidth = 1;
      busHeights.forEach(h => {
        if (h > 0 && h < height) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.lineTo(width, h);
          ctx.stroke();
        }
      });

      // Update and draw traveling data pulses
      experiencePulses.forEach(pulse => {
        pulse.xPercent += pulse.speed * dt;
        if (pulse.xPercent > 1.0) {
          pulse.xPercent = 0;
          pulse.busIndex = Math.floor(Math.random() * experienceBusCount);
          pulse.speed = 0.09 + Math.random() * 0.13;
        }

        const h = busHeights[pulse.busIndex];
        if (h > 0 && h < height) {
          const px = width * pulse.xPercent;
          
          // Outer pulse glow
          const gradPulse = ctx.createRadialGradient(px, h, 0, px, h, 14);
          gradPulse.addColorStop(0, 'rgba(255, 157, 77, 0.35)');
          gradPulse.addColorStop(0.5, 'rgba(255, 157, 77, 0.08)');
          gradPulse.addColorStop(1, 'rgba(255, 157, 77, 0)');
          ctx.fillStyle = gradPulse;
          ctx.beginPath();
          ctx.arc(px, h, 14, 0, Math.PI * 2);
          ctx.fill();

          // Core pulse dot
          ctx.fillStyle = 'rgba(255, 157, 77, 0.7)';
          ctx.beginPath();
          ctx.arc(px, h, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // --- PROJECTS SECTION (Particle Network/Constellation) ---
    if (elProjects && rectVisible(elProjects)) {
      const rect = elProjects.getBoundingClientRect();
      const localH = rect.height;

      // Update particle positions within section bounding limits
      projectParticles.forEach(p => {
        p.localX += p.vx * dt;
        p.localY += p.vy * dt;

        // Bounce walls
        if (p.localX < 0 || p.localX > width) p.vx *= -1;
        if (p.localY < 0 || p.localY > localH) p.vy *= -1;

        // Clamp
        p.localX = Math.max(0, Math.min(width, p.localX));
        p.localY = Math.max(0, Math.min(localH, p.localY));
      });

      // Draw connection lines between close nodes
      const maxConnDist = 120;
      for (let i = 0; i < projectParticleCount; i++) {
        const pA = projectParticles[i];
        const screenYA = rect.top + pA.localY;
        if (screenYA < 0 || screenYA > height) continue;

        for (let j = i + 1; j < projectParticleCount; j++) {
          const pB = projectParticles[j];
          const screenYB = rect.top + pB.localY;
          if (screenYB < 0 || screenYB > height) continue;

          const dx = pA.localX - pB.localX;
          const dy = screenYA - screenYB;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxConnDist) {
            const alpha = (1.0 - dist / maxConnDist) * 0.08;
            ctx.strokeStyle = `rgba(255, 157, 77, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pA.localX, screenYA);
            ctx.lineTo(pB.localX, screenYB);
            ctx.stroke();
          }
        }
      }

      // Draw project particle nodes
      ctx.fillStyle = 'rgba(255, 157, 77, 0.16)';
      projectParticles.forEach(p => {
        const screenY = rect.top + p.localY;
        if (screenY > 0 && screenY < height) {
          ctx.beginPath();
          ctx.arc(p.localX, screenY, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // --- CONTACT SECTION (Orbiting Glow Dots) ---
    if (elContact && rectVisible(elContact)) {
      const rect = elContact.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const baseRadX = rect.width / 2;
      const baseRadY = rect.height / 2;

      contactNodes.forEach(node => {
        const angle = lastTime * 0.0006 * node.speed + node.angleOffset;
        
        // Orbital elliptical coordinates
        const px = cx + baseRadX * node.orbitScaleX * Math.cos(angle);
        const py = cy + baseRadY * node.orbitScaleY * Math.sin(angle);

        if (px > 0 && px < width && py > 0 && py < height) {
          // Glow halo
          const gradNode = ctx.createRadialGradient(px, py, 0, px, py, 18);
          gradNode.addColorStop(0, 'rgba(255, 157, 77, 0.28)');
          gradNode.addColorStop(0.4, 'rgba(255, 157, 77, 0.05)');
          gradNode.addColorStop(1, 'rgba(255, 157, 77, 0)');
          ctx.fillStyle = gradNode;
          ctx.beginPath();
          ctx.arc(px, py, 18, 0, Math.PI * 2);
          ctx.fill();

          // Small point core
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
  }

  // --- Bounding Box Visibility Check Utility ---
  function rectVisible(el) {
    const rect = el.getBoundingClientRect();
    return rect.top < height && rect.bottom > 0;
  }

  // --- Start ---
  animate();
})();
