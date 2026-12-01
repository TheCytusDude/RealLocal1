import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ASSETS, SceneAssetConfig } from '../config/assets';

interface StageProps {
  activeChapter: number;
  scrollY: number;
}

export function Stage({ activeChapter, scrollY }: StageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement>(null);
  const threeStateRef = useRef<{
    renderer: THREE.WebGLRenderer | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    particles: THREE.Points | null;
    rafId: number | null;
    isPaused: boolean;
  }>({
    renderer: null,
    scene: null,
    camera: null,
    particles: null,
    rafId: null,
    isPaused: false
  });

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [canRunWebGL, setCanRunWebGL] = useState(false);

  // Check reduced motion and device performance
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(motionQuery.matches);

    const handleMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    motionQuery.addEventListener('change', handleMotionChange);

    // Performance constraint: skip WebGL when low-end (< 4 cores) or viewport < 820px
    const isLowEnd = typeof navigator !== 'undefined' && navigator.hardwareConcurrency < 4;
    const isSmallViewport = typeof window !== 'undefined' && window.innerWidth < 820;

    if (!motionQuery.matches && !isLowEnd && !isSmallViewport) {
      setCanRunWebGL(true);
    } else {
      setCanRunWebGL(false);
    }

    const handleResize = () => {
      const small = window.innerWidth < 820;
      setCanRunWebGL(!motionQuery.matches && !isLowEnd && !small);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // WebGL Three.js Drifting-Mist Particle and Fog Layer (z: 3)
  useEffect(() => {
    if (!canRunWebGL || prefersReducedMotion || !webglCanvasRef.current) {
      return;
    }

    const canvas = webglCanvasRef.current;
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Renderer with dpr capped at 1.5
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);

    const scene = new THREE.Scene();
    // Subtle pine-tinted fog
    scene.fog = new THREE.FogExp2(0x13201d, 0.0018);

    const camera = new THREE.PerspectiveCamera(55, width / height, 1, 1000);
    camera.position.z = 400;

    // Create 120 drifting-mist particles
    const particleCount = 120;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 800;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 500;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400;

      // Slow gentle horizontal drift with slight upward swirl
      velocities[i * 3] = 0.15 + Math.random() * 0.25;
      velocities[i * 3 + 1] = 0.04 + Math.random() * 0.08;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.08;

      scales[i] = 12 + Math.random() * 24;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Particle texture canvas (soft gaussian puff)
    const puffCanvas = document.createElement('canvas');
    puffCanvas.width = 64;
    puffCanvas.height = 64;
    const ctx = puffCanvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(245, 240, 228, 0.55)');
      gradient.addColorStop(0.4, 'rgba(143, 162, 140, 0.28)');
      gradient.addColorStop(1, 'rgba(19, 32, 29, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    const texture = new THREE.CanvasTexture(puffCanvas);

    const material = new THREE.PointsMaterial({
      size: 40,
      map: texture,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    threeStateRef.current = {
      renderer,
      scene,
      camera,
      particles,
      rafId: null,
      isPaused: false
    };

    // Pause animation when tab is hidden
    const handleVisibilityChange = () => {
      threeStateRef.current.isPaused = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Animation loop
    const animate = () => {
      if (!threeStateRef.current.isPaused && renderer && scene && camera && particles) {
        const posAttr = particles.geometry.attributes.position as THREE.BufferAttribute;
        const posArray = posAttr.array as Float32Array;

        for (let i = 0; i < particleCount; i++) {
          posArray[i * 3] += velocities[i * 3];
          posArray[i * 3 + 1] += velocities[i * 3 + 1];
          posArray[i * 3 + 2] += velocities[i * 3 + 2];

          // Wrap boundaries
          if (posArray[i * 3] > 450) posArray[i * 3] = -450;
          if (posArray[i * 3 + 1] > 300) posArray[i * 3 + 1] = -300;
        }
        posAttr.needsUpdate = true;
        renderer.render(scene, camera);
      }
      threeStateRef.current.rafId = requestAnimationFrame(animate);
    };

    threeStateRef.current.rafId = requestAnimationFrame(animate);

    const handleWindowResize = () => {
      if (!renderer || !camera) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleWindowResize);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleWindowResize);
      if (threeStateRef.current.rafId) {
        cancelAnimationFrame(threeStateRef.current.rafId);
      }
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, [canRunWebGL, prefersReducedMotion]);

  // Compute parallax translation & scale based on activeChapter & scrollY
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden isolation-isolate"
      style={{ backgroundColor: 'var(--pine)' }}
    >
      {/* 
        1. SCENE STACK (z 0):
        Absolute .scene-layer divs, one per chapter, with .base image and optional .depth cutout
      */}
      <div className="absolute inset-0 z-0">
        {ASSETS.scenes.map((scene: SceneAssetConfig) => {
          const isCurrent = activeChapter === scene.chapterIndex;
          const chapterOffset = (scrollY - (scene.chapterIndex - 1) * viewportHeight);

          // Parallax transform with higher multiplier on depth
          const baseTranslateY = prefersReducedMotion ? 0 : chapterOffset * 0.08;
          const depthTranslateY = prefersReducedMotion ? 0 : chapterOffset * 0.18;
          const baseScale = prefersReducedMotion ? 1 : 1 + Math.abs(chapterOffset) * 0.00012;

          return (
            <div
              key={scene.id}
              className={`scene-layer absolute inset-0 transition-opacity duration-700 ease-out ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* .base image or fallback pine gradient */}
              <div
                className="base absolute inset-0 w-full h-full bg-cover"
                style={{
                  backgroundImage: scene.baseImage ? `url(${scene.baseImage}), ${ASSETS.pineGradientFallback}` : ASSETS.pineGradientFallback,
                  backgroundPosition: scene.focalPointDesktop,
                  transform: `translate3d(0, ${baseTranslateY}px, 0) scale(${baseScale})`
                }}
              />

              {/* Optional .depth cutout (skipped if empty) */}
              {scene.depthCutout && (
                <div
                  className="depth absolute inset-0 w-full h-full bg-cover"
                  style={{
                    backgroundImage: `url(${scene.depthCutout})`,
                    backgroundPosition: scene.focalPointDesktop,
                    transform: `translate3d(0, ${depthTranslateY}px, 0)`
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* 
        2. COLOR WASH (z 2):
        Opacity-transitioning background colors per chapter
      */}
      <div
        className="absolute inset-0 z-[2] transition-colors duration-1000 ease-out pointer-events-none"
        style={{
          backgroundColor: ASSETS.scenes[activeChapter - 1]?.colorWash || '#13201d',
          opacity: ASSETS.scenes[activeChapter - 1]?.colorWashOpacity || 0.25
        }}
      />

      {/* 
        3. WEBGL THREE.JS CANVAS (z 3):
        Subtle drifting-mist particles & fog layer
      */}
      {canRunWebGL && !prefersReducedMotion && (
        <canvas
          ref={webglCanvasRef}
          className="absolute inset-0 z-[3] pointer-events-none w-full h-full opacity-60"
        />
      )}

      {/* 
        4. VIGNETTE (z 4):
        Radial-gradient overlay
      */}
      <div
        className="absolute inset-0 z-[4] pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(19, 32, 29, 0.45) 80%, rgba(19, 32, 29, 0.85) 100%)'
        }}
      />

      {/* 
        5. GRAIN (z 5):
        Generated inline with SVG feTurbulence, soft-light blend. No hotlinked texture files!
      */}
      <div className="absolute inset-0 z-[5] pointer-events-none mix-blend-soft-light opacity-35">
        <svg className="w-full h-full opacity-40" xmlns="http://www.w3.org/2000/svg">
          <filter id="realLocalNoiseFilter">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#realLocalNoiseFilter)" />
        </svg>
      </div>
    </div>
  );
}
