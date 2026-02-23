interface VirtElem {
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

// Mount a virtual element to the DOM
export function mount(virtElem: VirtElem, container: Element) {
    // Create the element
    const elem = document.createElement(virtElem.tag);
    virtElem.domElem = elem;
    // Set props
    Object.entries(virtElem.props).forEach(([key, value]) => {
        elem.setAttribute(key, value);
    });

    // Handle children
    if (typeof virtElem.children === 'string') {
        elem.textContent = virtElem.children
    } else {
        virtElem.children.forEach((child) => {
            mount(child, elem)
        });
    }

    // Mount to the DOM
    container.appendChild(elem)
}

// Unmount a virtual element from the DOM
export function unmount(virtElem: VirtElem) {
    if (virtElem.domElem && virtElem.domElem.parentNode) {
        virtElem.domElem.parentNode.removeChild(virtElem.domElem);
    }
}

// Take 2 virtElems, compare & figure out what's the difference
export function patch(oldElem: VirtElem, newElem: VirtElem) {
    // Case where the nodes have a different tag
    const domElem = (newElem.domElem = oldElem.domElem)
    if (!domElem) {
        return
    }
    if (oldElem.tag !== newElem.tag) {
        mount(newElem, domElem.parentNode as Element)
        unmount(oldElem)
        return
    }
    // from here on, all properties have the same tags, so we have to check the other properties
    // Case where the new vnode has string children
    if (typeof newElem.children === 'string') {
        domElem.textContent = newElem.children
        return
    }

    // Case where the new vnode has an array of vnodes
    else {
        // - The length of the children is the same
        const oldChildren = oldElem.children as VirtElem[]
        const newChildren = newElem.children as VirtElem[]
        const minLength = Math.min(oldChildren.length, newChildren.length)
        if (oldChildren.length === newChildren.length) {
            for (let i = 0; i < minLength; i++) {
                patch(oldChildren[i] as VirtElem, newChildren[i])
            }

        }
        // - The old node has more children than the new node. In this case, we need to remove the "extra" children from the DOM
        else if (oldChildren.length > newChildren.length) {
            oldChildren.slice(minLength).forEach((child) => {
                unmount(child)
            });

        }
        // - The new node has more children than the old node. In this case, we need to add additional children to the DOM.
        else if (oldChildren.length < newChildren.length) {
            newChildren.slice(minLength).forEach((child) => {
                mount(child, domElem)
            });
        }

    }
}
