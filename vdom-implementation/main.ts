import * as vdom from './vdom';

const e1 = vdom.h('div', { class: 'container' }, [
    vdom.h('div', {}, 'Capo'),
    vdom.h('span', {}, 'hello'),
    vdom.h('span', {}, 'world'),
])

const e2 = vdom.h('div', { class: 'container' }, [
	vdom.h('h1', {}, 'Hello there!'),
	vdom.h('p', {}, [
	vdom.h('p', {}, 'This is my Vue VDOM implementation from scratch'),
    ]),
	vdom.h(
        'img',
        {
            src: 'https://i.imgflip.com/7503aw.png?a489048',
            style: 'width: 350px; border-radius: 0.5rem;',
        },
        [],
    ),
])

vdom.mount(e1, document.getElementById('app') as Element)

setTimeout(() => {
    vdom.patch(e1, e2)
}, 3000)
