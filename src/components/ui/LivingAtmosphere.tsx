import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Multi-layered, GPU-composited volcanic crater smoke & drifting mountain mist
 * rendered over the Hero Gunung Bromo photography.
 */
export function HeroLivingSmoke() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
      data-testid="living-smoke-layer"
    >
      {/* Plume 1: Rising volcanic crater smoke from center-right Bromo peak */}
      <div
        className="absolute right-[8%] top-[18%] w-[460px] h-[340px] sm:w-[680px] sm:h-[460px] rounded-full blur-3xl animate-smoke-a"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,248,238,0.42) 0%, rgba(239,233,223,0.2) 42%, transparent 72%)',
        }}
      />

      {/* Plume 2: Secondary billowing caldera cloud */}
      <div
        className="absolute right-[24%] top-[28%] w-[380px] h-[300px] sm:w-[560px] sm:h-[420px] rounded-full blur-3xl animate-smoke-b"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,232,204,0.34) 0%, rgba(217,107,39,0.12) 48%, transparent 74%)',
        }}
      />

      {/* Plume 3: High altitude drifting fog */}
      <div
        className="absolute left-[18%] top-[10%] w-[420px] h-[280px] sm:w-[640px] sm:h-[360px] rounded-full blur-3xl animate-smoke-c"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(242,247,244,0.28) 0%, rgba(200,220,210,0.1) 50%, transparent 74%)',
        }}
      />

      {/* Low-valley rolling morning mist ribbon */}
      <div
        className="absolute -bottom-16 -left-[12%] right-[-12%] h-52 sm:h-64 blur-2xl animate-mist-drift"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(250,249,246,0.26) 28%, rgba(239,233,223,0.38) 54%, rgba(250,249,246,0.22) 80%, transparent 100%)',
        }}
      />

      {/* Subtle golden sunrise atmospheric dust motes */}
      {[
        { left: '22%', bottom: '18%', delay: '0s', size: 5 },
        { left: '46%', bottom: '26%', delay: '-3.5s', size: 4 },
        { left: '68%', bottom: '20%', delay: '-7s', size: 6 },
        { left: '81%', bottom: '32%', delay: '-5.2s', size: 4 },
      ].map((mote, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-amber-200/70 blur-[1px] animate-ember"
          style={{
            left: mote.left,
            bottom: mote.bottom,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            animationDelay: mote.delay,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Persistent scroll-reactive atmospheric mist layer that keeps lower sections alive
 * as the visitor scrolls down the page (uses passive scroll + rAF transform only).
 */
export function ScrollAliveMist() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = layerRef.current;
        if (!el) return;
        const y = window.scrollY || 0;
        const shiftX = Math.sin(y * 0.0022) * 34;
        const shiftY = -(y * 0.06) % 180;
        el.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print"
      aria-hidden="true"
    >
      <div ref={layerRef} className="w-full h-full transition-transform duration-150 ease-out">
        <div
          className="absolute top-[22%] -left-24 w-[420px] h-[420px] rounded-full blur-3xl animate-ambient-slow opacity-45 dark:opacity-30"
          style={{
            background:
              'radial-gradient(circle, rgba(22,58,43,0.14) 0%, rgba(217,107,39,0.06) 52%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-[60%] -right-24 w-[480px] h-[440px] rounded-full blur-3xl animate-mist-drift opacity-45 dark:opacity-30"
          style={{
            background:
              'radial-gradient(circle, rgba(217,107,39,0.12) 0%, rgba(22,58,43,0.1) 52%, transparent 74%)',
          }}
        />
      </div>
    </div>
  );
}

/**
 * Scroll-reveal wrapper so sections and cards stay smoothly animated as you scroll down.
 * Guarantees immediate visibility if IntersectionObserver is unsupported or element is in viewport.
 */
export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`scroll-reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
