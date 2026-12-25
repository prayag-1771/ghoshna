// Serves what has been kept on this device (src/lib/keep.ts puts it there) when the internet is missing or jammed.
const PATIENCE = 3000 // milliseconds the internet gets when there is a kept page
const ANY = { ignoreSearch: true, ignoreVary: true }

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') event.respondWith(page(request))
  // The parts Next.js loads for a click on a link. When they fail, it opens the page the ordinary way.
  else if (url.searchParams.has('_rsc')) event.respondWith(jammed() ? Response.error() : inTime(fetch(request), () => Response.error()))
  else if (/^\/(_next\/static|voice)\//.test(url.pathname)) {
    // The simulation reads its settings from the end of its own address. The browser keeps that by itself, so it only gets a copy when it has to.
    if (request.destination === 'worker' && navigator.onLine && !jammed()) return
    event.respondWith(file(request))
  }
})

// In a big crowd the network is often there, but nothing comes through. Waiting for it once is enough.
let jam = 0
const jammed = () => Date.now() - jam < 60_000

async function inTime(answer, otherwise) {
  const first = await Promise.race([answer, new Promise((done) => setTimeout(done, PATIENCE))])
  if (first) return first
  jam = Date.now()
  return otherwise()
}

async function page(request) {
  const kept = await caches.match(request, ANY)
  if (kept) {
    if (jammed()) return kept
    return inTime(fetch(request), () => kept).then((answer) => (answer.status < 500 ? answer : kept), () => kept)
  }
  try {
    return await fetch(request)
  } catch (error) {
    if (await caches.match('/places', ANY)) return Response.redirect('/places')
    throw error
  }
}

async function file(request) {
  const kept = await caches.match(request, ANY)
  if (!kept) return fetch(request)
  const range = request.headers.get('range')
  if (range) return piece(kept, range)
  // A kept answer brings the address it was kept under, without that ending. A new one takes the address that was asked for.
  return new Response(kept.body, kept)
}

// Players ask for sound in pieces, and some of them refuse a whole file.
async function piece(whole, range) {
  const bytes = await whole.arrayBuffer()
  const last = bytes.byteLength - 1
  const [, from = '0', to = ''] = /bytes=(\d*)-(\d*)/.exec(range) ?? []
  const start = from ? Number(from) : Math.max(0, bytes.byteLength - Number(to))
  const end = from && to ? Math.min(Number(to), last) : last
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: { 'content-type': whole.headers.get('content-type') ?? 'audio/mpeg', 'content-range': `bytes ${start}-${end}/${bytes.byteLength}`, 'accept-ranges': 'bytes' },
  })
}
