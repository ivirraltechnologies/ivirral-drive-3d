import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface PreloaderProps {
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => onComplete(),
      });
      tl.fromTo(
        textRef.current,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }
      )
        .to(fillRef.current, { width: '100%', duration: 0.85, ease: 'power2.inOut' }, '-=0.15')
        .to(wrapRef.current, { opacity: 0, yPercent: -100, duration: 0.65, ease: 'expo.inOut' });
    }, wrapRef);
    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div ref={wrapRef} className="preloader" role="status" aria-label="Loading IVIRRAL DRIVE showroom">
      <div ref={textRef} className="brand-mark" style={{ fontSize: '1.45rem', letterSpacing: '0.22em' }}>
        <span className="brand-slash" style={{ height: 28 }} />
        <span>IVIRRAL DRIVE</span>
      </div>
      <div className="preloader-bar-track">
        <div ref={fillRef} className="preloader-bar-fill" />
      </div>
      <button
        type="button"
        onClick={onComplete}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--ink-subtle)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.68rem',
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
        }}
      >
        Skip Intro
      </button>
    </div>
  );
};
