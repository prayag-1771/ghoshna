// Two places used for testing. `usual` is what each group is already doing, so "same" and that option lead to the same movement.
import { pandal } from '../../src/sim/place.ts'
import type { Listener } from '../../src/voice/types.ts'

export interface Place { listeners: Listener[]; usual: Record<string, string> }

export const PANDAL: Place = {
  usual: { hall: 'stay', passage: 'on', front: 'push', tail: 'on' },
  listeners: [
    { id: 'hall', where: 'inside the pandal hall', doing: 'looking at the decorations', options: { stay: 'Stay where I am', out: 'Leave by the way out', in: 'Leave by the way I came in' } },
    { id: 'passage', where: 'past the gate already, in the narrow way that leads into the hall', doing: 'walking in slowly, with people behind me', options: { on: 'Keep going forward into the hall', stop: 'Stop where I am', back: 'Turn round and go back to the gate' } },
    { id: 'front', where: 'in the lane at the gate', doing: 'waiting to go in', options: { push: 'Keep going in', stop: 'Stop where I am', back: 'Turn round and go back to the main road', past: 'Walk on past the gate' } },
    { id: 'tail', where: 'at the back of the line, near the main road', doing: 'waiting in the line', options: { on: 'Keep moving up with the line', stop: 'Stop where I am', back: 'Go back to the main road' } },
  ],
}

export const STATION: Place = {
  usual: { stairs: 'up', platform: 'stairs', bridge: 'across' },
  listeners: [
    { id: 'stairs', where: 'on the stairs up to the foot bridge', doing: 'climbing up', options: { up: 'Keep going up', stop: 'Stop where I am', down: 'Go back down to the platform' } },
    { id: 'platform', where: 'on platform 2, just off a train', doing: 'walking to the stairs', options: { stairs: 'Go to the stairs', wait: 'Wait on the platform', other: 'Use the other bridge at the far end' } },
    { id: 'bridge', where: 'on the foot bridge', doing: 'walking across', options: { across: 'Keep walking across', stop: 'Stop where I am', back: 'Turn round' } },
  ],
}

export const NOW = {
  rain: 'Heavy rain has just started.',
  full: 'The lane at the gate is getting very full.',
  dark: 'The lights have just gone out.',
  wire: 'Someone has shouted that a live electric wire has fallen.',
  smoke: 'There is smoke from a food stall next to the hall.',
  busy: 'It is a normal busy evening.',
  stairsFull: 'The stairs to the foot bridge are getting very full.',
}

/** The groups exactly as the simulation describes them, so that what is measured is what the page uses. */
export const SHIPPED: Place = {
  usual: { hall: 'stay', passage: 'on', front: 'on', tail: 'on' },
  listeners: pandal().areas.map((a) => ({ id: a.id, where: a.where, doing: a.doing, options: Object.fromEntries(a.options.map((o) => [o.id, o.text])) })),
}
