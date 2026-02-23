export interface VirtElem {
    tag: string
    props: Record<string, any>
    children: string | VirtElem[]
    domElem?: Element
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
}

export function unmount(virtElem: VirtElem): void {
    if (virtElem.domElem && virtElem.domElem.parentNode) {
        virtElem.domElem.parentNode.removeChild(virtElem.domElem);
    }
}

export function patch(oldElem: VirtElem, newElem: VirtElem): void {
    const domElem = (newElem.domElem = oldElem.domElem)
    if (!domElem) {
        return
    }
    if (oldElem.tag !== newElem.tag) {
        mount(newElem, domElem.parentNode as Element)
        unmount(oldElem)
        return
    }
    
    if (typeof newElem.children === 'string') {
        domElem.textContent = newElem.children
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
