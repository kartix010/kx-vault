// ============================================================================
// KX VAULT — 60FPS INTERACTIVE CONSTELLATION PARTICLES & MOUSE GLOW FX
// Zero-lag HTML5 Canvas engine (auto-pauses when vault unlocks to save battery!)
// ============================================================================
window.KXFX = (function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;
  let mouse = { x: -9999, y: -9999 };
  let running = false;

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles() {
    const count = window.innerWidth < 768 ? 38 : 76;
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 1.9 + 0.8,
        hue: Math.random() > 0.5 ? "96, 165, 250" : "129, 140, 248"
      });
    }
  }

  function frame() {
    if (!running || !ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      // Subtle mouse attraction/glow
      const dxm = mouse.x - p.x;
      const dym = mouse.y - p.y;
      const dm = Math.hypot(dxm, dym);
      if (dm < 150 && dm > 1) {
        p.x += (dxm / dm) * 0.18;
        p.y += (dym / dm) * 0.18;
      }

      // Draw particle
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.hue}, 0.78)`;
      ctx.fill();

      // Draw constellation links
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - dist / 130) * 0.28})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    canvas = document.getElementById("vault-particles");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    resize();
    seedParticles();
    if (!running) {
      running = true;
      frame();
    }
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  window.addEventListener("resize", () => {
    if (running) {
      resize();
      seedParticles();
    }
  });
  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches[0]) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
    }
  }, { passive: true });

  return { start, stop };
})();
