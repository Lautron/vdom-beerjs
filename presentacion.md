# Desmitificando el Virtual DOM: Cómo funciona por dentro

**Autor:** Ron Bachmann
**Evento:** BeerJS Córdoba
**Duración:** 30 minutos

---

# SLIDE 1: Portada (0:00 - 0:30)

# Desmitificando el Virtual DOM
## Cómo funciona por dentro

Ron Bachmann
BeerJS Córdoba

**Notas del presentador:**
- [Fondo minimalista oscuro con código o abstracto]
- [Animación: fade in suave del título]
- Sonrisa, mirar a la audiencia

---

# SLIDE 2: Sobre mí (0:30 - 1:30)

# Hola, soy Ron Bachmann

- Estudio en FAMAF (UNC)
- Blog: blog.ronbachmann.dev

## Experiencia
- Expty GmbH (Dec 2025 - Presente)
- Morphais (Feb 2024 - Oct 2025)

[Puedes encontrar los logos para cada una en images/]

# SLIDE 3: Hook + Chiste (1:30 - 2:30)

# Antes de empezar...

**Días desde que salió el último framework de JavaScript:** 0

**Notas del presentador:**
- [Contador grande en monospace centrado]
- [Pause para risas - tono irónico]
- Delivery: seco, medio sarcástico
- Seguimiento inmediato:

## El verdadero objetivo de hoy

Entender cómo funciona la herramienta que ya usan
y deje de ser una "caja negra mágica"

- [Caja negra visual → se abre lentamente revelando el interior]
- [Transición suave al problema real]

---

# SLIDE 4: El Problema (2:30 - 5:30)

# El DOM es lento

Cada manipulación = Reflow + Repaint

```javascript
// Esto es caro:
for(let i = 0; i < 1000; i++) {
  element.innerHTML += `<div>${i}</div>`;
}
// Resultado: 1000 reflows, 1000 repaints
```

## ¿Qué son?

**Reflow:** El navegador recalcula el layout (posición y tamaño de elementos)
- Ej: Cambiar width, height, agregar/quitar elementos

**Repaint:** El navegador vuelve a dibujar los píxeles
- Ej: Cambiar color, background, visibility

Cada manipulación del DOM puede causar ambos, y son operaciones caras.

**Notas del presentador:**
- [Animación mostrando el árbol DOM siendo reconstruido nodo por nodo]
- [Visual del navegador trabajando en exceso]
- Explicar brevemente qué es reflow y repaint

## La analogía del chef

**DOM Directo:**
Chef recibe pedido → Tira toda la comida → Cocina todo de nuevo

**Con VDOM:**
Chef compara pedidos → Solo cambia lo diferente

- [Benchmark visual: barra de carga lenta vs rápida]
- [Split screen mostrando la diferencia de performance]

**Transición:** "¿Cómo resolvemos esto?"

---

# SLIDE 5: La Solución (5:30 - 7:30)

# Virtual DOM

Una copia del DOM... pero en memoria (JavaScript puro)

```
Real DOM          Virtual DOM
   ↓                  ↓
[<div>]           { tag: 'div',
  [<h1>]            props: {},
    "Hola"          children: [
  [<p>]               { tag: 'h1', ... },
    "Mundo"           { tag: 'p', ... }
```

**Notas del presentador:**
- [Diagrama de dos árboles lado a lado]
- [Flecha animada mostrando "diff" entre ambos]
- Enfatizar: "Es solo un objeto JavaScript"

---

# SLIDE 6: Tu Implementación - `h()` (7:30 - 10:30)

# Paso 1: Creando nodos virtuales

La función `h()`

```typescript
interface VirtElem {
    tag: string
    props: Record<string, any>
    children: string | VirtElem[]
    domElem?: Element  // Referencia al DOM real
}

export function h(
    tag: string,
    props: Record<string, any>,
    children: string | VirtElem[]
): VirtElem {
    return { tag, props, children }
}
```

**Notas del presentador:**
- [Código resaltado línea por línea]
- [Animación: el código se transforma visualmente en un árbol]

## Uso práctico

```typescript
const vnode = h('div', { class: 'container' }, [
  h('h1', {}, 'Hola Mundo'),
  h('p', {}, 'Esto es VDOM')
])
```

- [Mostrar el objeto resultante]
- [Visual del árbol generado]

---

# SLIDE 7: Tu Implementación - `mount()` (10:30 - 13:30)

# Paso 2: Del virtual al real

La función `mount()` crea elementos DOM reales

```typescript
export function mount(virtElem: VirtElem, container: Element) {
  // 1. Crear elemento DOM
  const elem = document.createElement(virtElem.tag);
  virtElem.domElem = elem;  // Guardar referencia

  // 2. Aplicar props como atributos
  Object.entries(virtElem.props).forEach(([key, value]) => {
    elem.setAttribute(key, value);
  });

  // 3. Manejar children recursivamente
  if (typeof virtElem.children === 'string') {
    elem.textContent = virtElem.children;
  } else {
    virtElem.children.forEach(child => mount(child, elem));
  }

  // 4. Insertar en el DOM
  container.appendChild(elem);
}
```

**Notas del presentador:**
- [Visual del árbol siendo "construido" nodo por nodo]
- [Animación mostrando la recursión paso a paso]
- [Números 1-4 apareciendo secuencialmente junto al código]

---

# SLIDE 8: Tu Implementación - `patch()` (13:30 - 18:30)

# Paso 3: El algoritmo de reconciliación

El corazón del VDOM: comparar y actualizar SOLO lo necesario

```typescript
export function patch(oldElem: VirtElem, newElem: VirtElem) {
  const domElem = (newElem.domElem = oldElem.domElem);
  if (!domElem) return;

  // CASO 1: Tags diferentes → reemplazar todo
  if (oldElem.tag !== newElem.tag) {
    mount(newElem, domElem.parentNode as Element);
    unmount(oldElem);
    return;
  }

  // CASO 2: Nuevo children es texto
  if (typeof newElem.children === 'string') {
    domElem.textContent = newElem.children;
    return;
  }

  // CASO 3: Arrays de children → comparar recursivamente
  const oldChildren = oldElem.children as VirtElem[];
  const newChildren = newElem.children as VirtElem[];
  const minLength = Math.min(oldChildren.length, newChildren.length);

  // Actualizar children existentes
  for (let i = 0; i < minLength; i++) {
    patch(oldChildren[i], newChildren[i]);
  }

  // Remover extras
  if (oldChildren.length > newChildren.length) {
    oldChildren.slice(minLength).forEach(unmount);
  }

  // Agregar nuevos
  if (newChildren.length > oldChildren.length) {
    newChildren.slice(minLength).forEach(child => mount(child, domElem));
  }
}
```

**Notas del presentador:**
- [Diagrama animado mostrando los 3 casos]
- [Resaltar CASO 1, CASO 2, CASO 3 con colores diferentes]
- [Animación de árbol antes/después mostrando qué nodos cambian]
- **Punto clave:** "Noten: solo tocamos lo que cambió"

---

# SLIDE 9: Demo en Vivo (18:30 - 23:30)

# Demo en vivo

```typescript
// Estado inicial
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

// Simular update
setTimeout(() => {
  patch(v1, v2);  // ← Solo cambia lo necesario
}, 3000);
```

**Notas del presentador:**
- [Panel dividido: código a la izquierda, resultado a la derecha]
- [Botón "Ejecutar" o auto-play]
- [Inspector del DOM mostrando solo los nodos que cambian - resaltados en verde/rojo]
- [Animación lenta del patch() para que se vea qué hace]

**Interactividad:**
- [Slider para ajustar el tiempo del setTimeout]
- [Toggle para ver con/without VDOM]

---

# SLIDE 10: Benchmarks (23:30 - 26:30)

# Rendimiento: VDOM vs DOM directo

| Operación | DOM Directo | Con VDOM | Mejora |
|-----------|-------------|----------|--------|
| 1000 updates | 850ms | 12ms | 70x |
| Lista de 500 items | 1.2s | 45ms | 26x |
| Cambio de 1 atributo | 15ms | 0.1ms | 150x |

**Notas del presentador:**
- [Gráfico de barras comparativo animado]
- [Barras creciendo progresivamente]
- **Disclaimer pequeño:** "Números ilustrativos - dependen del caso de uso"

## Cuándo más importa

- Listas grandes que cambian frecuentemente
- Updates rápidos (cada 16ms)
- Aplicaciones complejas con mucho estado

- Páginas estáticas
- Formularios simples
- Landing pages

---

# SLIDE 11: Tu VDOM vs React (26:30 - 29:30)

# Lo que React tiene de más

| Feature | Tu Implementación | React |
|---------|------------------|-------|
| Keys para listas | no | si |
| Fragments (<>...</>) | no | si |
| Event delegation | no | si |
| Fiber (concurrencia) | no | si |
| Batch updates | no | si |
| DevTools | no | si |

**Notas del presentador:**
- [Tabla apareciendo fila por fila]
- **Mensaje:** "Entendimos el 20% que da el 80% del valor"
- "No necesitamos implementarlo todo para comprenderlo"

## ¿Y Vue?

Vue 2: VDOM clásico (similar a tu implementación)
Vue 3: VDOM + Compiler + Signals
Futuro: Menos VDOM, más compile-time optimization

---

# SLIDE 12: ¿Por qué NO VDOM? (29:30 - 33:30)

# La evolución del frontend

2010: jQuery (manipulación directa)
2013: React (VDOM)
2016: Vue 2 (VDOM)
2019: Svelte (compile-time)
2023: Vue 3 Signals / SolidJS

**Notas del presentador:**
- [Timeline visual de la evolución]
- [Flechas mostrando la tendencia]

## Cuándo el VDOM es overkill

- Apps pequeñas (usan más memoria del necesario)
- Landing pages (carga extra innecesaria)
- Apps con updates poco frecuentes

## Alternativas modernas

**Svelte:** Compila a código vanilla, sin runtime
**SolidJS:** Signals + VDOM selectivo
**Vue 3:** Compiler optimiza antes del runtime

- [Benchmarks mostrando: Vanilla > Frameworks modernos > VDOM tradicional]
- "A veces, menos abstracción = más performance"

---

# SLIDE 13: Recursos y Cierre (33:30 - 34:30)

# Recursos

- Código completo: github.com/tuusuario/vdom-demo
- "How React Reconciliation Works"
- "Building a Virtual DOM from Scratch"
- Documentación de Vue - Reactivity Fundamentals

## TL;DR

- VDOM = Representación en memoria del DOM
- Reconciliación = Comparar y actualizar eficientemente
- Entenderlo te hace mejor desarrollador, aunque no lo implementes

**Notas del presentador:**
- [QR code grande a tu repo]
- [Links clickeables si es digital]
- Sonrisa, abierto a preguntas

# Preguntas?

**Días desde que salió el último framework:** probablemente 0

_(Pero ahora entienden cómo funcionan)_

- [Volver al chiste del contador - cierre en círculo]

---

## CHECKLIST TÉCNICO PARA REVEAL.JS

### Setup inicial:
- [ ] Instalar Impress.js
- [ ] Configurar tema oscuro minimalista
- [ ] Habilitar highlight.js para código
- [ ] Configurar transiciones y posiciones 3D

### Slides que necesitan animaciones:
- Slide 2: Contador animado + apertura de caja negra
- Slide 3: Reconstrucción del árbol DOM
- Slide 5: Transformación de código a árbol
- Slide 6: Construcción nodo por nodo
- Slide 7: Diagrama de 3 casos del patch
- Slide 8: Demo interactivo con inspector
- Slide 9: Gráfico de barras creciendo
- Slide 11: Timeline de evolución

### Código a embeber:
- Copiar `vdom.ts` completo
- Copiar `main.ts` como ejemplo
- Preparar snippets en slides

### Elementos interactivos:
- Slide 8: Botón "Ejecutar demo"
- Slide 8: Slider para tiempo de setTimeout
- Slide 8: Toggle VDOM vs DOM directo

### Estilo visual:
- Fuentes: Monospace para código, Sans-serif para texto
- Colores: Tema oscuro (fondo #1a1a1a, texto #f0f0f0)
- Resaltado de código: Tema tipo dracula o monokai
- Animaciones: Suaves, no distractibles
- Usar posiciones X/Y/Z para efecto "steps"

## Colores y fuentes
### Dark
--text: #c9d1d9;
--background: #1d202a;
--primary: #57a5ff;
--secondary: #a373f7;
--accent: #f77f64;

### Fuentes
## Display font
Jetbrains Mono

## Support font
Work san


---

## NOTAS DE TIMING

- **0:00-0:30** - Portada
- **0:30-1:30** - Sobre mí (1 min)
- **1:30-2:30** - Hook + Chiste (1 min)
- **2:30-5:30** - El problema (3 min)
- **5:30-7:30** - La solución (2 min)
- **7:30-10:30** - Implementación: h() (3 min)
- **10:30-13:30** - Implementación: mount() (3 min)
- **13:30-18:30** - Implementación: patch() (5 min)
- **18:30-23:30** - Demo en vivo (5 min)
- **23:30-26:30** - Benchmarks (3 min)
- **26:30-29:30** - Comparación con React/Vue (3 min)
- **29:30-33:30** - ¿Por qué no VDOM? (4 min)
- **33:30-34:30** - Recursos y cierre (1 min)

**Buffer:** 1.5 minutos para imprevistos/preguntas durante la charla
