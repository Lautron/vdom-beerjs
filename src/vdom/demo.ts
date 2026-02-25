import { h, mount, patch, setVDOMCallbacks, resetNodeIndex } from './vdom';

const DEFAULT_CODE = `const v1 = h('div', { class: 'container' }, [
  h('span', {}, 'Hola'),
  h('span', {}, 'Mundo')
]);

const v2 = h('div', { class: 'container' }, [
  h('h1', {}, '¡Cambiado!'),
  h('p', {}, 'Esto es VDOM')
]);

mount(v1, app);

setTimeout(() => {
  patch(v1, v2);
}, 3000);`;

let demoContainer: HTMLElement | null = null;
let inspector: HTMLElement | null = null;
let timeoutId: number | null = null;

let metrics = {
    mounted: 0,
    patched: 0,
    unmounted: 0
};

function initDemo(): void {
    const appEl = document.getElementById('demo-app');
    const inspectorEl = document.getElementById('demo-inspector');
    
    if (!appEl || !inspectorEl) return;
    
    demoContainer = appEl;
    inspector = inspectorEl;
    
    inspector.innerHTML = '';
}

function log(message: string, color: string = '#c9d1d9'): void {
    if (!inspector) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const row = document.createElement('div');
    row.style.color = color;

    const timeEl = document.createElement('span');
    timeEl.style.color = '#57a5ff';
    timeEl.textContent = `[${timestamp}] `;

    row.appendChild(timeEl);
    row.append(document.createTextNode(message));
    inspector.appendChild(row);
    inspector.scrollTop = inspector.scrollHeight;
}

function logSeparator(): void {
    if (!inspector) return;
    
    inspector.innerHTML += '<div style="border-top: 1px solid #333; margin: 0.5rem 0;"></div>';
}

function updateMetricsDisplay(): void {
    if (!inspector) return;
    
    const metricsEl = document.getElementById('demo-metrics');
    if (metricsEl) {
        metricsEl.innerHTML = `
            <span style="color: #3fb950;">+${metrics.mounted} mount</span> ·
            <span style="color: #d29922;">~${metrics.patched} patch</span> ·
            <span style="color: #f77f64;">-${metrics.unmounted} unmount</span>
        `;
    }
}

function onMount(tag: string, index: number): void {
    metrics.mounted++;
    log(`mount(${index}): <${tag}>`, '#3fb950');
}

function onPatch(tag: string, index: number, action: string): void {
    metrics.patched++;
    let color = '#d29922';
    let actionText = action;
    if (action === 'text') actionText = 'text changed';
    if (action === 'replaced') actionText = 'replaced';
    log(`patch(${index}): <${tag}> ${actionText}`, color);
}

function onUnmount(tag: string, index: number): void {
    metrics.unmounted++;
    log(`unmount(${index}): <${tag}>`, '#f77f64');
}

function resetMetrics(): void {
    metrics = { mounted: 0, patched: 0, unmounted: 0 };
    updateMetricsDisplay();
}

let pendingTimeouts: number[] = [];

function runUserCode(): void {
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    pendingTimeouts.forEach(id => clearTimeout(id));
    pendingTimeouts = [];
    
    if (!demoContainer) {
        initDemo();
    }
    
    if (!demoContainer) return;
    
    demoContainer.innerHTML = '';
    logSeparator();
    log('=== Ejecutando código ===', '#a373f7');
    resetMetrics();
    resetNodeIndex();
    
    setVDOMCallbacks(onMount, onPatch, onUnmount);
    
    const editorEl = document.getElementById('demo-editor') as HTMLTextAreaElement | null;
    if (!editorEl) return;
    
    const source = editorEl.value;
    
    const customLog = (msg: string, color?: string): void => {
        log(msg, color || '#c9d1d9');
    };
    
    const wait = (ms: number): Promise<void> => {
        return new Promise(resolve => {
            const id = window.setTimeout(resolve, ms);
            pendingTimeouts.push(id);
        });
    };
    
    const customSetTimeout = (fn: () => void, ms: number): void => {
        const id = window.setTimeout(() => {
            pendingTimeouts = pendingTimeouts.filter(t => t !== id);
            resetNodeIndex();
            fn();
        }, ms);
        pendingTimeouts.push(id);
    };
    
    try {
        const fn = new Function(
            'h', 'mount', 'patch', 'app', 'log', 'wait', 'setTimeout',
            `"use strict";
            ${source}`
        );
        
        fn(h, mount, patch, demoContainer, customLog, wait, customSetTimeout);
        
    } catch (err) {
        log(`Error: ${String(err)}`, '#f77f64');
    }
    
    const checkDone = (): void => {
        if (pendingTimeouts.length === 0 && timeoutId === null) {
            const btnRun = document.getElementById('btn-run') as HTMLButtonElement | null;
            if (btnRun) {
                btnRun.disabled = false;
                btnRun.textContent = 'Ejecutar';
            }
            updateMetricsDisplay();
            log('Ejecución completada.', '#a373f7');
        } else {
            setTimeout(checkDone, 100);
        }
    };
    
    const btnRun = document.getElementById('btn-run') as HTMLButtonElement | null;
    if (btnRun) {
        btnRun.disabled = true;
        btnRun.textContent = 'Ejecutando...';
    }
    
    setTimeout(checkDone, 150);
}

function setupDemoControls(): void {
    const btnRun = document.getElementById('btn-run') as HTMLButtonElement | null;
    const btnReset = document.getElementById('btn-reset') as HTMLButtonElement | null;
    const editor = document.getElementById('demo-editor') as HTMLTextAreaElement | null;
    
    if (btnRun) {
        btnRun.addEventListener('click', () => {
            runUserCode();
        });
    }
    
    if (btnReset && editor) {
        btnReset.addEventListener('click', () => {
            editor.value = DEFAULT_CODE;
        });
    }
}

export function initDemoOnSlide(): void {
    setupDemoControls();
}
