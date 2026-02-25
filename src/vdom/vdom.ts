export interface VirtElem {
    tag: string
    props: Record<string, any>
    children: string | VirtElem[]
    domElem?: Element
    id?: string
}

let _onMount: ((tag: string, index: number) => void) | null = null;
let _onPatch: ((tag: string, index: number, action: string) => void) | null = null;
let _onUnmount: ((tag: string, index: number) => void) | null = null;
let _nodeIndex = 0;

export function setVDOMCallbacks(
    onMount: (tag: string, index: number) => void,
    onPatch: (tag: string, index: number, action: string) => void,
    onUnmount: (tag: string, index: number) => void
): void {
    _onMount = onMount;
    _onPatch = onPatch;
    _onUnmount = onUnmount;
}

export function resetVDOMCallbacks(): void {
    _onMount = null;
    _onPatch = null;
    _onUnmount = null;
}

export function resetNodeIndex(): void {
    _nodeIndex = 0;
}

export function getNextNodeIndex(): number {
    return _nodeIndex++;
}

export function h(tag: string, props: Record<string, any>, children: string | VirtElem[]): VirtElem {
    return {
        tag,
        props,
        children
    }
}

export function mount(virtElem: VirtElem, container: Element): void {
    const elem = document.createElement(virtElem.tag);
    virtElem.domElem = elem;
    
    const index = getNextNodeIndex();
    
    Object.entries(virtElem.props).forEach(([key, value]) => {
        elem.setAttribute(key, value);
    });

    if (typeof virtElem.children === 'string') {
        elem.textContent = virtElem.children
    } else {
        virtElem.children.forEach((child) => {
            mount(child, elem)
        });
    }

    container.appendChild(elem)
    
    if (_onMount) {
        _onMount(virtElem.tag, index);
    }
}

export function unmount(virtElem: VirtElem): void {
    if (virtElem.domElem && virtElem.domElem.parentNode) {
        const index = getNextNodeIndex();
        virtElem.domElem.parentNode.removeChild(virtElem.domElem);
        
        if (_onUnmount) {
            _onUnmount(virtElem.tag, index);
        }
    }
}

export function patch(oldElem: VirtElem, newElem: VirtElem): void {
    const domElem = (newElem.domElem = oldElem.domElem)
    if (!domElem) {
        return
    }
    if (oldElem.tag !== newElem.tag) {
        const index = getNextNodeIndex();
        const parent = domElem.parentNode as Element | null
        if (!parent) {
            return
        }
        const nextSibling = domElem.nextSibling
        mount(newElem, parent)
        if (newElem.domElem) {
            parent.insertBefore(newElem.domElem, nextSibling)
        }
        unmount(oldElem)
        
        if (_onPatch) {
            _onPatch(newElem.tag, index, 'replaced');
        }
        return
    }
    
    if (typeof newElem.children === 'string') {
        if (oldElem.children !== newElem.children) {
            const index = getNextNodeIndex();
            domElem.textContent = newElem.children
            
            if (_onPatch) {
                _onPatch(newElem.tag, index, 'text');
            }
        }
        return
    }
    else {
        const oldChildren = oldElem.children as VirtElem[]
        const newChildren = newElem.children as VirtElem[]
        const minLength = Math.min(oldChildren.length, newChildren.length)
        
        if (oldChildren.length === newChildren.length) {
            for (let i = 0; i < minLength; i++) {
                patch(oldChildren[i] as VirtElem, newChildren[i])
            }
        }
        else if (oldChildren.length > newChildren.length) {
            oldChildren.slice(minLength).forEach((child) => {
                unmount(child)
            });
        }
        else if (oldChildren.length < newChildren.length) {
            newChildren.slice(minLength).forEach((child) => {
                mount(child, domElem)
            });
        }
    }
}
