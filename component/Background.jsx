"use client";

import { useEffect, useRef } from "react";

export default function Background() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) return;

    let animationFrame = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];

    let isVisible = true;
    let reducedMotion = false;

    const CONFIG = {
      particleArea: 8500,

      minParticles: 45,
      maxParticles: 300,

      minSize: 1.0,
      maxSize: 2.8,

      minSpeed: 0.14,
      maxSpeed: 0.55,

      connectionDistance: 135,
      connectionOpacity: 0.15,
      connectionWidth: 0.65,

      mouseRadius: 210,
      mouseForce: 1.25,

      cyanChance: 0.055,

      cellJitter: 0.28,

      mobileParticleMultiplier: 0.62,

      maxDpr: 1.5,
    };

    const mouse = {
      x: null,
      y: null,
    };

    function random(min, max) {
      return Math.random() * (max - min) + min;
    }

    function isMobileViewport() {
      return window.innerWidth < 768;
    }

    function calculateParticleCount() {
      const area = width * height;

      let count = Math.floor(area / CONFIG.particleArea);

      count = Math.max(
        CONFIG.minParticles,
        Math.min(CONFIG.maxParticles, count),
      );

      if (isMobileViewport()) {
        count = Math.floor(count * CONFIG.mobileParticleMultiplier);

        count = Math.max(30, count);
      }

      return count;
    }

    class Particle {
      constructor(x, y) {
        this.x = x;
        this.y = y;

        this.size = random(CONFIG.minSize, CONFIG.maxSize);

        const speed = random(CONFIG.minSpeed, CONFIG.maxSpeed);

        const angle = Math.random() * Math.PI * 2;

        this.speedX = Math.cos(angle) * speed;

        this.speedY = Math.sin(angle) * speed;

        this.isCyan = Math.random() < CONFIG.cyanChance;
      }

      update() {
        if (reducedMotion) {
          return;
        }

        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x < -6) {
          this.x = width + 6;
        }

        if (this.x > width + 6) {
          this.x = -6;
        }

        if (this.y < -6) {
          this.y = height + 6;
        }

        if (this.y > height + 6) {
          this.y = -6;
        }

        if (mouse.x === null || mouse.y === null) {
          return;
        }

        const dx = this.x - mouse.x;

        const dy = this.y - mouse.y;

        const distanceSquared = dx * dx + dy * dy;

        const radius = CONFIG.mouseRadius;

        if (distanceSquared >= radius * radius) {
          return;
        }

        const distance = Math.sqrt(distanceSquared);

        if (distance < 0.001) {
          return;
        }

        const force = (radius - distance) / radius;

        this.x += (dx / distance) * force * CONFIG.mouseForce;

        this.y += (dy / distance) * force * CONFIG.mouseForce;
      }

      draw() {
        ctx.beginPath();

        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);

        ctx.fillStyle = this.isCyan
          ? "rgba(0, 220, 255, 0.78)"
          : "rgba(139, 92, 246, 0.76)";

        ctx.fill();

        if (this.size > 2.1) {
          ctx.beginPath();

          ctx.arc(this.x, this.y, this.size * 2.2, 0, Math.PI * 2);

          ctx.fillStyle = this.isCyan
            ? "rgba(0, 220, 255, 0.035)"
            : "rgba(139, 92, 246, 0.035)";

          ctx.fill();
        }
      }
    }

    function createEvenParticles(count) {
      const result = [];

      if (count <= 0 || width <= 0 || height <= 0) {
        return result;
      }

      const aspectRatio = width / Math.max(height, 1);

      let columns = Math.ceil(Math.sqrt(count * aspectRatio));

      columns = Math.max(1, columns);

      const rows = Math.ceil(count / columns);

      const cellWidth = width / columns;

      const cellHeight = height / rows;

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          if (result.length >= count) {
            break;
          }

          const centerX = column * cellWidth + cellWidth / 2;

          const centerY = row * cellHeight + cellHeight / 2;

          const jitterX = cellWidth * CONFIG.cellJitter;

          const jitterY = cellHeight * CONFIG.cellJitter;

          let x = centerX + random(-jitterX, jitterX);

          let y = centerY + random(-jitterY, jitterY);

          x = Math.max(2, Math.min(width - 2, x));

          y = Math.max(2, Math.min(height - 2, y));

          result.push(new Particle(x, y));
        }
      }

      return result;
    }

    function buildParticles() {
      const count = calculateParticleCount();

      particles = createEvenParticles(count);
    }

    function createSpatialGrid() {
      const cellSize = CONFIG.connectionDistance;

      const grid = new Map();

      for (const particle of particles) {
        const cellX = Math.floor(particle.x / cellSize);

        const cellY = Math.floor(particle.y / cellSize);

        const key = `${cellX},${cellY}`;

        let cell = grid.get(key);

        if (!cell) {
          cell = [];

          grid.set(key, cell);
        }

        cell.push(particle);
      }

      return {
        grid,
        cellSize,
      };
    }

    function connectParticles() {
      if (particles.length < 2) {
        return;
      }

      const { grid, cellSize } = createSpatialGrid();

      const maxDistance = CONFIG.connectionDistance;

      const maxDistanceSquared = maxDistance * maxDistance;

      for (const [key, cellParticles] of grid) {
        const [cellX, cellY] = key.split(",").map(Number);

        for (let offsetX = -1; offsetX <= 1; offsetX++) {
          for (let offsetY = -1; offsetY <= 1; offsetY++) {
            const neighborKey = `${cellX + offsetX},${cellY + offsetY}`;

            const neighbors = grid.get(neighborKey);

            if (!neighbors) {
              continue;
            }

            for (const particleA of cellParticles) {
              for (const particleB of neighbors) {
                if (particleA === particleB) {
                  continue;
                }

                if (particleA.x > particleB.x) {
                  continue;
                }

                if (particleA.x === particleB.x && particleA.y > particleB.y) {
                  continue;
                }

                const dx = particleA.x - particleB.x;

                const dy = particleA.y - particleB.y;

                const distanceSquared = dx * dx + dy * dy;

                if (distanceSquared > maxDistanceSquared) {
                  continue;
                }

                const distance = Math.sqrt(distanceSquared);

                const strength = 1 - distance / maxDistance;

                if (strength <= 0.04) {
                  continue;
                }

                const isCyan = particleA.isCyan || particleB.isCyan;

                ctx.beginPath();

                ctx.strokeStyle = isCyan
                  ? `rgba(0, 220, 255, ${strength * CONFIG.connectionOpacity})`
                  : `rgba(139, 92, 246, ${strength * CONFIG.connectionOpacity})`;

                ctx.lineWidth = CONFIG.connectionWidth;

                ctx.moveTo(particleA.x, particleA.y);

                ctx.lineTo(particleB.x, particleB.y);

                ctx.stroke();
              }
            }
          }
        }
      }
    }

    function drawAmbientGlow() {
      const glowRadius = Math.max(width, height) * 0.62;

      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.02,
        0,
        width * 0.5,
        height * 0.02,
        glowRadius,
      );

      glow.addColorStop(0, "rgba(139, 92, 246, 0.055)");

      glow.addColorStop(0.35, "rgba(139, 92, 246, 0.022)");

      glow.addColorStop(1, "rgba(139, 92, 246, 0)");

      ctx.fillStyle = glow;

      ctx.fillRect(0, 0, width, height);
    }

    function resizeCanvas() {
      width = window.innerWidth;

      height = window.innerHeight;

      dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);

      canvas.width = Math.floor(width * dpr);

      canvas.height = Math.floor(height * dpr);

      canvas.style.width = "100vw";

      canvas.style.height = "100vh";

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      buildParticles();
    }

    function handleMouseMove(event) {
      if (reducedMotion) {
        return;
      }

      mouse.x = event.clientX;

      mouse.y = event.clientY;
    }

    function handleMouseLeave() {
      mouse.x = null;
      mouse.y = null;
    }

    function handleVisibilityChange() {
      isVisible = document.visibilityState === "visible";

      if (isVisible && animationFrame === null) {
        animationFrame = requestAnimationFrame(animate);
      }
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    function handleMotionChange(event) {
      reducedMotion = event.matches;

      if (reducedMotion) {
        mouse.x = null;
        mouse.y = null;
      }
    }

    reducedMotion = motionQuery.matches;

    function animate() {
      animationFrame = null;

      if (!isVisible) {
        return;
      }

      ctx.fillStyle = "#000000";

      ctx.fillRect(0, 0, width, height);

      drawAmbientGlow();

      for (const particle of particles) {
        particle.update();
      }

      connectParticles();

      for (const particle of particles) {
        particle.draw();
      }

      animationFrame = requestAnimationFrame(animate);
    }

    resizeCanvas();

    window.addEventListener("resize", resizeCanvas, {
      passive: true,
    });

    window.addEventListener("mousemove", handleMouseMove, {
      passive: true,
    });

    window.addEventListener("mouseleave", handleMouseLeave, {
      passive: true,
    });

    document.addEventListener("visibilitychange", handleVisibilityChange);

    motionQuery.addEventListener("change", handleMotionChange);

    const handleThemeChange = () => {
      if (animationFrame === null) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    const themeObserver = new MutationObserver(() => {
      handleThemeChange();
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    animate();

    return () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }

      themeObserver.disconnect();

      window.removeEventListener("resize", resizeCanvas);

      window.removeEventListener("mousemove", handleMouseMove);

      window.removeEventListener("mouseleave", handleMouseLeave);

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      motionQuery.removeEventListener("change", handleMotionChange);

      mouse.x = null;
      mouse.y = null;
      particles = [];
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-pdf-ignore="true"
      className="
        pointer-events-none
        fixed
        inset-0
        z-0
        h-screen
        w-screen
        print:hidden
      "
      aria-hidden="true"
    />
  );
}
