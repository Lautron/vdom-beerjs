import { h, mount, patch, VirtElem } from './vdom';

let currentV1: VirtElem | null = null;
let currentV2: VirtElem | null = null;
let demoContainer: HTMLElement | null = null;
let inspector: HTMLElement | null = null;

function initDemo(): void {
    const appEl = document.getElementById('demo-app');
    const inspectorEl = document.getElementById('demo-inspector');
    
    if (!appEl || !inspectorEl) return;
    
    demoContainer = appEl;
    inspector = inspectorEl;
    
    updateInspector('Estado inicial');
}

function updateInspector(action: string): void {
    if (!inspector) return;
    
    const timestamp = new Date().toLocaleTimeString();
    inspector.innerHTML += `<div><span style="color: #57a5ff;">[${timestamp}]</span> ${action}</div>`;
    inspector.scrollTop = inspector.scrollHeight;
}

function runDemo(timeout: number, useVDOM: boolean): void {
    if (!demoContainer) {
        initDemo();
    }
    
    if (!demoContainer) return;
    
    demoContainer.innerHTML = '';
    
    const v1 = h('div', { class: 'container' }, [
        h('span', {}, 'Hola'),
        h('span', {}, 'Mundo')
    ]);
    
    const v2 = h('div', { class: 'container' }, [
        h('h1', {}, '¡Cambiado!'),
        h('p', {}, 'Esto es VDOM')
    ]);
    
    currentV1 = v1;
    currentV2 = v2;
    
    if (useVDOM) {
        updateInspector('Montando con VDOM...');
        mount(v1, demoContainer);
        updateInspector('Montado. Esperando update...');
        
        setTimeout(() => {
            updateInspector('Ejecutando patch()...');
            patch(v1, v2);
            updateInspector('Patch completo. Solo se actualizó lo necesario.');
        }, timeout);
    } else {
        updateInspector('Montando con DOM directo (sin VDOM)...');
        const container = document.createElement('div');
        container.className = 'container';
        
        const span1 = document.createElement('span');
        span1.textContent = 'Hola';
        
        const span2 = document.createElement('span');
        span2.textContent = 'Mundo';
        
        container.appendChild(span1);
        container.appendChild(span2);
        demoContainer.appendChild(container);
        
        updateInspector('DOM directo. Esperando update...');
        
        setTimeout(() => {
            updateInspector('Reemplazando todo el contenido...');
            container.innerHTML = '';
            
            const h1 = document.createElement('h1');
            h1.textContent = '¡Cambiado!';
            
            const p = document.createElement('p');
            p.textContent = 'Esto es VDOM';
            
            container.appendChild(h1);
            container.appendChild(p);
            
            updateInspector('DOM directo: Se reemplazó todo el contenido.');
        }, timeout);
    }
}

function setupDemoControls(): void {
    const btnRun = document.getElementById('btn-run');
    const slider = document.getElementById('timeout-slider') as HTMLInputElement | null;
    const sliderValue = document.getElementById('timeout-value');
    const toggleVDOM = document.getElementById('toggle-vdom') as HTMLInputElement | null;
    
    if (btnRun && slider && sliderValue && toggleVDOM) {
        let timeout = 3000;
        let useVDOM = true;
        
        slider.addEventListener('input', () => {
            timeout = parseInt(slider.value);
            sliderValue.textContent = timeout.toString();
        });
        
        toggleVDOM.addEventListener('change', () => {
            useVDOM = toggleVDOM.checked;
        });
        
        btnRun.addEventListener('click', () => {
            runDemo(timeout, useVDOM);
        });
    }
}

export function initDemoOnSlide(): void {
    setupDemoControls();
}
