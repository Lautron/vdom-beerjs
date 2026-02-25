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
