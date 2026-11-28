'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'motion/react';

/** Leaves server-rendered content visible; motion is an enhancement on intersection. */
export function RevealSection({ children, className, ...props }: HTMLMotionProps<'section'>) {
  const reduced = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  return (
    <motion.section
      {...props}
      className={'reveal-section ' + (className || '')}
      initial={false}
      data-revealed={revealed && !reduced}
      onViewportEnter={() => setRevealed(true)}
      whileInView={reduced ? undefined : { opacity: [0.6, 1], y: [24, 0] }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}

export function ParallaxImage({ children }: { children: ReactNode }) {
  const target = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  return (
    <motion.div ref={target} className="hero-parallax" style={{ y: reduced ? 0 : y }}>
      {children}
    </motion.div>
  );
}

export function ReadingProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 35, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      className="reading-progress"
      style={{ scaleX: reduced ? scrollYProgress : scaleX }}
    />
  );
}

export function ScrollCue() {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      className="scroll-cue"
      onClick={(e) => {
        const section = e.currentTarget.closest('section');
        if (section)
          window.scrollTo({
            top: section.getBoundingClientRect().bottom + window.scrollY - 85,
            behavior: reduced ? 'instant' : 'smooth',
          });
      }}
      aria-label="Explore the sections below"
    >
      <span className="scroll-cue-track">
        <span />
      </span>
      <span>Explore below</span>
    </button>
  );
}
