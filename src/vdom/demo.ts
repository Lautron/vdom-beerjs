import { h, mount, patch, setVDOMCallbacks, resetNodeIndex } from './vdom';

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

function runDemo(timeout: number, useVDOM: boolean): void {
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    
    if (!demoContainer) {
        initDemo();
    }
    
    if (!demoContainer) return;
    
    demoContainer.innerHTML = '';
    logSeparator();
    log(useVDOM ? '=== Modo VDOM ===' : '=== Modo DOM directo ===', '#a373f7');
    resetMetrics();
    resetNodeIndex();
    
    setVDOMCallbacks(onMount, onPatch, onUnmount);
    
    const v1 = h('div', { class: 'container' }, [
        h('span', {}, 'Hola'),
        h('span', {}, 'Mundo')
    ]);
    
    const v2 = h('div', { class: 'container' }, [
        h('h1', {}, '¡Cambiado!'),
        h('p', {}, 'Esto es VDOM')
    ]);
    
    if (useVDOM) {
        log('Montando árbol VDOM...');
        mount(v1, demoContainer);
        
        timeoutId = window.setTimeout(() => {
            resetNodeIndex();
            log('Ejecutando patch()...');
            patch(v1, v2);
            updateMetricsDisplay();
            log('Patch completo.', '#a373f7');
            timeoutId = null;
        }, timeout);
    } else {
        log('Montando con DOM directo...');
        const container = document.createElement('div');
        container.className = 'container';
        
        const span1 = document.createElement('span');
        span1.textContent = 'Hola';
        
        const span2 = document.createElement('span');
        span2.textContent = 'Mundo';
        
        container.appendChild(span1);
        container.appendChild(span2);
        demoContainer.appendChild(container);
        
        log('DOM creado.', '#3fb950');
        metrics.mounted = 2;
        
        timeoutId = window.setTimeout(() => {
            log('Reemplazando todo el contenido...', '#f77f64');
            container.innerHTML = '';
            
            const h1 = document.createElement('h1');
            h1.textContent = '¡Cambiado!';
            
            const p = document.createElement('p');
            p.textContent = 'Esto es VDOM';
            
            container.appendChild(h1);
            container.appendChild(p);
            
            metrics.unmounted = 2;
            metrics.mounted = 4;
            updateMetricsDisplay();
            log('DOM directo: Se reemplazo todo el contenido.', '#f77f64');
            timeoutId = null;
        }, timeout);
    }
}

function updateCodeDisplay(timeout: number, useVDOM: boolean): void {
    const codeEl = document.getElementById('demo-code');
    if (!codeEl) return;
    
    const vdomPart = useVDOM 
        ? `patch(v1, v2);  // ← Solo cambia lo necesario`
        : `// Sin VDOM: innerHTML = '' + recreate`;
    
    codeEl.textContent = `// Estado inicial
const v1 = h('div', { class: 'container' }, [
  h('span', {}, 'Hola'),
  h('span', {}, 'Mundo')
]);

// Nuevo estado
const v2 = h('div', { class: 'container' }, [
  h('h1', {}, '¡Cambiado!'),
  h('p', {}, 'Esto es VDOM')
]);

// Montar inicial
mount(v1, document.getElementById('app'));

// Simular update (${timeout}ms)
setTimeout(() => {
  ${vdomPart}
}, ${timeout});`;
}

function setupDemoControls(): void {
    const btnRun = document.getElementById('btn-run') as HTMLButtonElement | null;
    const slider = document.getElementById('timeout-slider') as HTMLInputElement | null;
    const sliderValue = document.getElementById('timeout-value');
    const toggleVDOM = document.getElementById('toggle-vdom') as HTMLInputElement | null;
    
    if (btnRun && slider && sliderValue && toggleVDOM) {
        let timeout = 3000;
        let useVDOM = true;
        
        const updateUI = (): void => {
            sliderValue.textContent = timeout.toString();
            updateCodeDisplay(timeout, useVDOM);
        };
        
        slider.addEventListener('input', () => {
            timeout = parseInt(slider.value);
            updateUI();
        });
        
        toggleVDOM.addEventListener('change', () => {
            useVDOM = toggleVDOM.checked;
            updateUI();
        });
        
        btnRun.addEventListener('click', () => {
            btnRun.disabled = true;
            btnRun.textContent = 'Ejecutando...';
            
            runDemo(timeout, useVDOM);
            
            const checkDone = (): void => {
                if (timeoutId === null) {
                    btnRun.disabled = false;
                    btnRun.textContent = 'Ejecutar';
                } else {
                    setTimeout(checkDone, 100);
                }
            };
            setTimeout(checkDone, timeout + 100);
        });
        
        updateUI();
    }
}

export function initDemoOnSlide(): void {
    setupDemoControls();
}
