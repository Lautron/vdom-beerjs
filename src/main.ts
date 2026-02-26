import 'impress.js/js/impress.js';
import 'highlight.js/styles/github-dark.css';
import { initDemoOnSlide } from './vdom/demo';
import { initBenchmarkOnSlide } from './vdom/benchmark';

declare global {
  interface Window {
    impress: () => {
      init: () => void;
      goto: (el: Element | string) => void;
      prev: () => void;
      next: () => void;
      lib: Record<string, unknown>;
    };
    hljs: {
      highlightAll: () => void;
      registerLanguage: (name: string, lang: any) => void;
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
    if (window.impress) {
        const impressInstance = window.impress();
        impressInstance.init();
    }
    
    if (window.hljs) {
        window.hljs.highlightAll();
    }

    const hookSlideCounter = () => {
        const hookSlide = document.getElementById('slide-03b-hook');
        if (!hookSlide) return;

        const counterNumber = hookSlide.querySelector('.counter-number') as HTMLParagraphElement | null;
        if (!counterNumber) return;

        const lastFrameworkDate = new Date('2025-12-02');
        const today = new Date();
        const initialValue = Math.floor((today.getTime() - lastFrameworkDate.getTime()) / (1000 * 60 * 60 * 24));
        
        const startDelay = 3000;
        const duration = 5000;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let animationId: number | null = null;
        let startTime: number | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;

        const animate = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.round(initialValue * (1 - easeOut));
            counterNumber.textContent = currentValue.toString();

            if (progress < 1) {
                animationId = requestAnimationFrame(animate);
            }
        };

        const startCountdown = () => {
            if (prefersReducedMotion) {
                counterNumber.textContent = '0';
                return;
            }
            counterNumber.textContent = initialValue.toString();
            timeoutId = setTimeout(() => {
                if (document.body.contains(counterNumber)) {
                    animationId = requestAnimationFrame(animate);
                }
            }, startDelay);
        };

        const stopCountdown = () => {
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
            if (animationId !== null) {
                cancelAnimationFrame(animationId);
                animationId = null;
            }
            startTime = null;
            counterNumber.textContent = initialValue.toString();
        };

        document.addEventListener('impress:stepenter', (e: Event) => {
            const target = (e as CustomEvent).target as HTMLElement;
            if (target.id === 'slide-03b-hook') {
                startCountdown();
            }
        });

        document.addEventListener('impress:stepleave', (e: Event) => {
            const target = (e as CustomEvent).target as HTMLElement;
            if (target.id === 'slide-03b-hook') {
                stopCountdown();
            }
        });
    };
    hookSlideCounter();
    
    const demoSlide = document.getElementById('slide-09-demo');
    if (demoSlide) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    initDemoOnSlide();
                    observer.disconnect();
                }
            });
        }, { threshold: 0.5 });
        
        observer.observe(demoSlide);
    }

    initBenchmarkOnSlide();
    
    console.log('Presentacion impresjs iniciada');
    console.log('Navegacion: Flechas / Space / ESC para overview');
});
