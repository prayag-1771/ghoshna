/** The place in 3D: ground, cloth walls, lights, loudspeakers, rain, and everybody in it. */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Place } from "@/sim/place";
import type { Recording } from "@/sim/run";

export interface Tag {
  id: string;
  text: string;
  x: number;
  y: number;
  z: number;
}

interface Options {
  still?: boolean;
  orbit?: boolean;
  /** Pixels at the top and bottom that controls cover. */
  inset?: [number, number];
  onTags?: (at: { id: string; x: number; y: number; shown: boolean }[]) => void;
}

const BONE = new THREE.Color("#e6dccb");
const AMBER = new THREE.Color("#f0a13a");
const RED = new THREE.Color("#ff3b1f");
const HEARD = new THREE.Color("#5fa8e6");
const PRESS = new THREE.Color("#d9b489");
const CLOTH = ["#b8321c", "#e9a12b", "#f1e6d2", "#b8321c", "#2f6f5b", "#f1e6d2"];

const GONE = 65535;

/** A standing person, low enough in detail for thousands of them. */
function person() {
  const profile = [
    [0, 0], [0.13, 0], [0.12, 0.42], [0.17, 0.86], [0.2, 1.12], [0.21, 1.3], [0.14, 1.4], [0.06, 1.43], [0.055, 1.47],
    [0.1, 1.51], [0.115, 1.59], [0.09, 1.68], [0.04, 1.72], [0, 1.73],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(profile, 8);
  body.scale(1, 1, 0.72);
  body.computeVertexNormals();
  return body;
}

/** A pair of horn loudspeakers on a pole, the kind every pandal has. */
function loudspeaker(turn: number) {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: "#d8d2c4", roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
  const throat = new THREE.MeshStandardMaterial({ color: "#3a352c", roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ color: "#a07a45", roughness: 0.9 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), wood);
  pole.position.y = 2.3;
  group.add(pole);
  const curve = [[0.1, 0], [0.13, 0.3], [0.24, 0.62], [0.5, 0.95], [0.86, 1.16], [0.9, 1.16]].map(([r, y]) => new THREE.Vector2(r, y));
  const bell = new THREE.LatheGeometry(curve, 28);
  for (const side of [-0.62, 0.62]) {
    const horn = new THREE.Group();
    const shape = new THREE.Mesh(bell, shell);
    const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), throat);
    driver.position.y = -0.2;
    const plug = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), throat);
    plug.position.y = 0.72;
    horn.add(shape, driver, plug);
    // Points out along +z, tipped down a little, then turned to its side.
    horn.rotation.set(Math.PI / 2 + 0.22, 0, 0);
    const arm = new THREE.Group();
    arm.position.y = 4.5;
    arm.rotation.y = turn + side;
    arm.add(horn);
    horn.position.z = 0.35;
    group.add(arm);
  }
  return group;
}

function stripes() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 8;
  const g = canvas.getContext("2d")!;
  CLOTH.forEach((colour, i) => {
    const w = 384 / CLOTH.length;
    const fold = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
    const c = new THREE.Color(colour);
    fold.addColorStop(0, `#${c.clone().multiplyScalar(0.55).getHexString()}`);
    fold.addColorStop(0.45, `#${c.getHexString()}`);
    fold.addColorStop(1, `#${c.clone().multiplyScalar(0.62).getHexString()}`);
    g.fillStyle = fold;
    g.fillRect(i * w, 0, w + 1, 8);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The white rice-paste drawing on the floor of the hall. */
function alpana() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  g.translate(size / 2, size / 2);
  g.strokeStyle = g.fillStyle = "#f3e8d6";
  g.lineCap = "round";
  const ring = (r: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  [90, 210, 226, 372, 470, 488].forEach((r, i) => ring(r, i % 2 ? 4 : 9));
  const petals = (count: number, from: number, to: number, width: number, filled = false) => {
    for (let k = 0; k < count; k++) {
      g.save();
      g.rotate((k / count) * Math.PI * 2);
      g.beginPath();
      g.moveTo(from, 0);
      g.bezierCurveTo(from + (to - from) * 0.3, -width, from + (to - from) * 0.75, -width * 0.8, to, 0);
      g.bezierCurveTo(from + (to - from) * 0.75, width * 0.8, from + (to - from) * 0.3, width, from, 0);
      g.lineWidth = 6;
      if (filled) g.fill();
      else g.stroke();
      g.restore();
    }
  };
  petals(8, 14, 84, 20, true);
  petals(12, 98, 204, 30);
  petals(24, 236, 364, 24);
  petals(24, 262, 340, 9, true);
  for (let k = 0; k < 48; k++) {
    g.beginPath();
    g.arc(Math.cos((k / 48) * 6.2832) * 420, Math.sin((k / 48) * 6.2832) * 420, k % 2 ? 7 : 14, 0, 6.2832);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function glow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const spot = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  spot.addColorStop(0, "rgba(255,236,190,1)");
  spot.addColorStop(0.18, "rgba(255,196,96,0.75)");
  spot.addColorStop(0.5, "rgba(255,150,50,0.16)");
  spot.addColorStop(1, "rgba(255,140,40,0)");
  g.fillStyle = spot;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export class CrowdScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  private controls?: OrbitControls;
  private world = new THREE.Group();
  private people?: THREE.InstancedMesh;
  private shades?: THREE.InstancedMesh;
  private heat?: { mesh: THREE.Mesh; data: Uint8Array; texture: THREE.DataTexture; w: number; h: number };
  private rain: THREE.LineSegments;
  private rings: THREE.Mesh[] = [];
  private place?: Place;
  private recording?: Recording;
  private tags: Tag[] = [];
  private turn = new Float32Array(0);
  private request = 0;
  private visible = true;
  private last = 0;
  private clock = 0;
  /** Seconds into the run. Set this to play or drag. */
  time = 0;
  /** Between these seconds the loudspeakers are talking. */
  speaking: [number, number] | null = null;
  /** Tone of the rings: what you said, or a line that works. */
  good = false;
  raining = false;
  /** Something else is in front of it, so there is nothing to draw. */
  covered = false;
  private readonly o: Options;

  constructor(canvas: HTMLCanvasElement, options: Options = {}) {
    this.o = options;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene.fog = new THREE.Fog("#14120f", 70, 150);
    this.scene.add(new THREE.HemisphereLight("#cfd9e6", "#3a2a1c", 1.5));
    const moon = new THREE.DirectionalLight("#dfe7f2", 1.6);
    moon.position.set(-18, 40, -10);
    this.scene.add(moon);
    this.scene.add(this.world);
    this.rain = this.makeRain();
    this.scene.add(this.rain);
    if (options.orbit) {
      this.controls = new OrbitControls(this.camera, canvas);
      this.controls.enableDamping = true;
      this.controls.enablePan = false;
      this.controls.minPolarAngle = 0.15;
      this.controls.maxPolarAngle = 1.2;
      this.controls.enableZoom = false;
    }
    const tick = (now: number) => {
      this.request = requestAnimationFrame(tick);
      if (!this.visible || this.covered) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.clock += dt;
      this.draw(dt);
    };
    this.request = requestAnimationFrame(tick);
  }

  private makeRain() {
    const n = 900;
    const at = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 90 - 15;
      const y = Math.random() * 26;
      const z = Math.random() * 60 - 12;
      at.set([x, y, z, x - 0.12, y + 0.9, z], i * 6);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: "#a9bccd", transparent: true, opacity: 0.32 }));
    rain.visible = false;
    rain.frustumCulled = false;
    return rain;
  }

  setPlace(place: Place) {
    if (this.place === place) return;
    this.place = place;
    this.world.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
    });
    this.world.clear();
    this.rings = [];
    const { w, h } = place;
    const hall = place.areas.find((a) => a.id === "hall")!.rects[0];
    const gate = place.gates[0].rect;

    // Ground, and the open places on it
    const lines = new THREE.GridHelper(240, 240, "#3a352b", "#262219");
    (lines.material as THREE.Material).transparent = true;
    (lines.material as THREE.Material).opacity = 0.55;
    lines.position.set(w / 2, -0.02, h / 2);
    this.world.add(lines);
    const path = new THREE.MeshStandardMaterial({ color: "#4a4237", roughness: 0.95 });
    for (const r of place.open) {
      const inHall = r === hall || (r.x0 === hall.x0 && r.y0 === hall.y0);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(r.x1 - r.x0, r.y1 - r.y0),
        inHall ? new THREE.MeshStandardMaterial({ color: "#5a2417", roughness: 0.9 }) : path,
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set((r.x0 + r.x1) / 2, inHall ? 0.012 : 0.004, (r.y0 + r.y1) / 2);
      this.world.add(floor);
    }
    const size = Math.min(hall.x1 - hall.x0, hall.y1 - hall.y0) * 0.92;
    const drawing = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: alpana(), transparent: true, opacity: 0.5, depthWrite: false }),
    );
    drawing.rotation.x = -Math.PI / 2;
    drawing.position.set((hall.x0 + hall.x1) / 2, 0.025, (hall.y0 + hall.y1) / 2);
    this.world.add(drawing);

    // Cloth walls around everything except the lane
    const cloth = stripes();
    const wall = (x0: number, z0: number, x1: number, z1: number, height: number) => {
      const length = Math.hypot(x1 - x0, z1 - z0);
      if (length < 0.05) return;
      const map = cloth.clone();
      map.needsUpdate = true;
      map.repeat.x = length / 4.2;
      const side = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
      const top = new THREE.MeshStandardMaterial({ color: "#f0b144", roughness: 0.6, emissive: "#a35a10", emissiveIntensity: 0.35 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, 0.16), [top, top, top, top, side, side]);
      mesh.position.set((x0 + x1) / 2, height / 2, (z0 + z1) / 2);
      mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      this.world.add(mesh);
    };
    const [side, out] = [place.open[3], place.open[4]];
    const low = 1.15;
    wall(hall.x0, hall.y1, hall.x1, hall.y1, 3.4);
    wall(hall.x0, hall.y0, hall.x0, hall.y1, low);
    wall(hall.x0, hall.y0, gate.x0, hall.y0, low);
    wall(gate.x1, hall.y0, hall.x1, hall.y0, low);
    wall(hall.x1, hall.y0, hall.x1, side.y0, low);
    wall(hall.x1, side.y1, hall.x1, hall.y1, low);
    const lane = place.open[0];
    wall(gate.x0, lane.y1, gate.x0, hall.y0, low);
    wall(gate.x1, lane.y1, gate.x1, hall.y0, low);
    wall(hall.x1, side.y0, out.x0, side.y0, low);
    wall(hall.x1, side.y1, out.x1, side.y1, low);
    wall(out.x0, lane.y1, out.x0, side.y0, low);
    wall(out.x1, lane.y1, out.x1, side.y1, low);

    // House fronts close the lane on both sides
    const walls = ["#5c5243", "#4d4a42", "#66523f", "#544c45"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    const lit = new THREE.MeshBasicMaterial({ color: "#ffc873" });
    const dim = new THREE.MeshBasicMaterial({ color: "#7a5a30" });
    let houses = 0;
    const front = (x0: number, x1: number, z: number, height: number, depth: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.12, height, depth), walls[houses++ % walls.length]);
      mesh.position.set((x0 + x1) / 2, height / 2, z);
      this.world.add(mesh);
      if (height < 1.2) return;
      const n = Math.floor((x1 - x0) / 1.7);
      for (let k = 0; k < n; k++) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), (k * 5 + houses * 3) % 4 ? lit : dim);
        pane.position.set(x0 + ((k + 0.5) / n) * (x1 - x0), height * 0.56, z - depth / 2 - 0.02);
        pane.rotation.y = Math.PI;
        this.world.add(pane);
      }
    };
    for (let x = 0, k = 0; x < w; k++) {
      const wide = Math.min(w - x, 4 + ((k * 7) % 4));
      front(x, x + wide, lane.y0 - 0.45, 0.5 + ((k * 5) % 3) * 0.12, 0.8);
      x += wide;
    }
    for (const [a, b] of [[0, gate.x0], [gate.x1, out.x0], [out.x1, w]])
      for (let x = a, k = 1; x < b - 0.2; k++) {
        const wide = Math.min(b - x, 5 + ((k * 7) % 4));
        front(x, x + wide, lane.y1 + 0.9, 2.1 + ((k * 5) % 4) * 0.4, 1.6);
        x += wide;
      }

    // The gate: two cloth pillars and an arch of lights
    const pillar = new THREE.MeshStandardMaterial({ color: "#c23a20", roughness: 0.7 });
    const bulbs: THREE.Vector3[] = [];
    for (const [x0, x1, z, high] of [[gate.x0, gate.x1, lane.y1, 4.6], [out.x0, out.x1, lane.y1, 3.4]]) {
      for (const x of [x0 - 0.35, x1 + 0.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, high, 0.5), pillar);
        post.position.set(x, high / 2, z);
        this.world.add(post);
      }
      const middle = (x0 + x1) / 2;
      const reach = (x1 - x0) / 2 + 0.35;
      for (let k = 0; k <= 22; k++) {
        const a = Math.PI * (k / 22);
        bulbs.push(new THREE.Vector3(middle + Math.cos(a) * reach, high + Math.sin(a) * reach * 0.62, z));
      }
    }
    // Strings of lights over the lane and the hall
    const string = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => {
      const points: THREE.Vector3[] = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const p = a.clone().lerp(b, u);
        p.y -= Math.sin(Math.PI * u) * sag;
        points.push(p);
        bulbs.push(p);
      }
      this.world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: "#5b4a30" })));
    };
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    for (let x = 4; x < w - 4; x += 8.5) string(at(x, 5.4, lane.y0), at(x + 4, 5.4, lane.y1), 0.8, 9);
    const corners = [at(hall.x0, 5.6, hall.y0), at(hall.x1, 5.6, hall.y0), at(hall.x1, 6.2, hall.y1), at(hall.x0, 6.2, hall.y1)];
    corners.forEach((c, k) => {
      string(c, corners[(k + 1) % 4], 1, 22);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, c.y, 8), new THREE.MeshStandardMaterial({ color: "#a07a45", roughness: 0.9 }));
      pole.position.set(c.x, c.y / 2, c.z);
      this.world.add(pole);
    });
    const lights = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(bulbs),
      new THREE.PointsMaterial({ map: glow(), size: 1.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#ffd9a0" }),
    );
    this.world.add(lights);
    // The stage at the back, with a half-round backdrop
    const middle = (hall.x0 + hall.x1) / 2;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 1.4), new THREE.MeshStandardMaterial({ color: "#e4d3b4", roughness: 0.8 }));
    plinth.position.set(middle, 0.35, hall.y1 - 0.8);
    this.world.add(plinth);
    for (const [r, colour, z] of [[3.9, "#e9a12b", 0.32], [3.4, "#b8321c", 0.4], [2.7, "#f1e6d2", 0.48], [2.2, "#1f5c4b", 0.56]] as const) {
      const fan = new THREE.Mesh(new THREE.CircleGeometry(r, 40, 0, Math.PI), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7, emissive: colour, emissiveIntensity: 0.12 }));
      fan.position.set(middle, 0.7, hall.y1 - z);
      fan.rotation.y = Math.PI;
      this.world.add(fan);
    }
    const lamp = new THREE.PointLight("#ffb765", 120, 26, 1.8);
    lamp.position.set(middle, 5, (hall.y0 + hall.y1) / 2);
    this.world.add(lamp);
    const gateLamp = new THREE.PointLight("#ffb765", 60, 16, 1.8);
    gateLamp.position.set((gate.x0 + gate.x1) / 2, 5, lane.y1 - 2);
    this.world.add(gateLamp);

    for (const s of place.loudspeakers) {
      const horn = loudspeaker(Math.PI);
      horn.position.set(s.x, 0, s.y);
      horn.scale.setScalar(1.2);
      this.world.add(horn);
      for (let k = 0; k < 3; k++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.965, 1, 72),
          new THREE.MeshBasicMaterial({ color: "#ffcf87", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(s.x, 0.06, s.y);
        ring.userData.lag = k / 3;
        this.world.add(ring);
        this.rings.push(ring);
      }
    }

    // Where it gets too tight, the ground glows
    const cells = { w: Math.ceil(w), h: Math.ceil(h) };
    const data = new Uint8Array(cells.w * cells.h * 4);
    const texture = new THREE.DataTexture(data, cells.w, cells.h);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    const hot = new THREE.Mesh(new THREE.PlaneGeometry(cells.w, cells.h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    hot.rotation.x = Math.PI / 2;
    hot.position.set(cells.w / 2, 0.05, cells.h / 2);
    (hot.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
    this.world.add(hot);
    this.heat = { mesh: hot, data, texture, ...cells };

    this.tags = [
      { id: "in", text: `Way in, ${place.gates[0].width} m`, x: (gate.x0 + gate.x1) / 2, y: 7, z: lane.y1 },
      { id: "out", text: `Way out, ${place.gates[1].width} m`, x: (out.x0 + out.x1) / 2, y: 5.2, z: lane.y1 },
      { id: "road", text: "Main road", x: 1.5, y: 2.6, z: (lane.y0 + lane.y1) / 2 },
      { id: "hall", text: "Hall", x: hall.x0 + 2, y: 6.6, z: hall.y1 },
    ];
    this.frame();
  }

  tagList() {
    return this.tags;
  }

  setRecording(recording: Recording | undefined) {
    this.recording = recording;
    if (!recording) return;
    if (!this.people || this.people.instanceMatrix.count < recording.people) {
      if (this.people) this.scene.remove(this.people);
      if (this.shades) this.scene.remove(this.shades);
      const n = recording.people;
      this.people = new THREE.InstancedMesh(person(), new THREE.MeshStandardMaterial({ roughness: 0.75 }), n);
      this.people.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      const disc = new THREE.CircleGeometry(0.3, 12);
      disc.rotateX(-Math.PI / 2);
      this.shades = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.4, depthWrite: false }), n);
      for (const mesh of [this.people, this.shades]) {
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.scene.add(mesh);
      }
      this.turn = new Float32Array(n);
    }
  }

  /** Moves the camera back until the whole place fits, then centres it. */
  private frame() {
    const { place, camera } = this;
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    if (!place || !w || !h) return;
    const [top, bottom] = this.o.inset ?? [0, 0];
    const room = { w: w - 32, h: Math.max(120, h - top - bottom - 24) };
    const hall = place.areas.find((a) => a.id === "hall")!.rects[0];
    const corners = place.open.flatMap(({ x0, y0, x1, y1 }) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => new THREE.Vector3(x, 1.2, y)));
    corners.push(new THREE.Vector3(hall.x0, 5.4, hall.y1), new THREE.Vector3(hall.x1, 5.4, hall.y1));
    // On a tall screen the lane runs away from you, on a wide one across it.
    const turn = w / h < 1.15 ? 0.95 : w / h < 1.9 ? 0.3 : 0.15;
    const dir = new THREE.Vector3(-Math.sin(turn), w / h < 1.15 ? 1.25 : 1.02, -Math.cos(turn)).normalize();
    const target = new THREE.Vector3(place.w / 2, 0, place.h / 2);
    camera.aspect = w / h;
    camera.clearViewOffset();
    const seen = (back: number) => {
      camera.position.copy(target).addScaledVector(dir, back);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const c of corners) {
        const p = c.clone().project(camera);
        box.x0 = Math.min(box.x0, ((p.x + 1) / 2) * w);
        box.x1 = Math.max(box.x1, ((p.x + 1) / 2) * w);
        box.y0 = Math.min(box.y0, ((1 - p.y) / 2) * h);
        box.y1 = Math.max(box.y1, ((1 - p.y) / 2) * h);
      }
      return box;
    };
    let near = 20;
    let far = 320;
    for (let k = 0; k < 22; k++) {
      const middle = (near + far) / 2;
      const box = seen(middle);
      if (box.x1 - box.x0 > room.w || box.y1 - box.y0 > room.h) near = middle;
      else far = middle;
    }
    const box = seen(far);
    camera.setViewOffset(w, h, (box.x0 + box.x1) / 2 - w / 2, (box.y0 + box.y1) / 2 - (top + (h - top - bottom) / 2), w, h);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = far * 1.05;
    fog.far = far * 2.1;
    if (this.controls) {
      this.controls.target.copy(target);
      this.controls.update();
    }
  }

  resize() {
    const { clientWidth, clientHeight } = this.renderer.domElement;
    if (!clientWidth || !clientHeight) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.frame();
  }

  setVisible(on: boolean) {
    this.visible = on;
  }

  private draw(dt: number) {
    const { recording: r, people, shades, heat } = this;
    if (r && people && shades) {
      const at = Math.min(r.frames - 1.001, Math.max(0, this.time / r.every));
      const f = Math.floor(at);
      const u = at - f;
      const n = r.people;
      const m = people.instanceMatrix.array as Float32Array;
      const s = shades.instanceMatrix.array as Float32Array;
      const c = people.instanceColor!.array as Float32Array;
      heat?.data.fill(0);
      for (let i = 0; i < n; i++) {
        const a = (f * n + i) * 2;
        const b = a + n * 2;
        const o = i * 16;
        if (r.xy[a] === GONE || r.xy[b] === GONE) {
          m.fill(0, o, o + 16);
          s.fill(0, o, o + 16);
          continue;
        }
        const x = (r.xy[a] + (r.xy[b] - r.xy[a]) * u) / 100;
        const z = (r.xy[a + 1] + (r.xy[b + 1] - r.xy[a + 1]) * u) / 100;
        const dx = r.xy[b] - r.xy[a];
        const dz = r.xy[b + 1] - r.xy[a + 1];
        const step = Math.hypot(dx, dz) / 100;
        if (step > 0.06) {
          let turn = Math.atan2(dx, dz) - this.turn[i];
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          this.turn[i] += turn * Math.min(1, dt * 8);
        }
        const cos = Math.cos(this.turn[i]);
        const sin = Math.sin(this.turn[i]);
        const tall = 0.92 + ((i * 37) % 17) / 100;
        const bob = this.o.still ? 0 : Math.abs(Math.sin(this.clock * 7 + i * 1.7)) * Math.min(0.07, step * 0.12);
        m[o] = cos * tall;
        m[o + 2] = -sin * tall;
        m[o + 5] = tall;
        m[o + 8] = sin * tall;
        m[o + 10] = cos * tall;
        m[o + 12] = x;
        m[o + 13] = bob;
        m[o + 14] = z;
        m[o + 15] = 1;
        s[o] = s[o + 5] = s[o + 10] = s[o + 15] = 1;
        s[o + 12] = x;
        s[o + 13] = 0.03;
        s[o + 14] = z;

        const tight = r.tight[f * n + i] / 16;
        const mood = r.mood[f * n + i];
        const base = mood === 2 ? HEARD : mood === 1 ? PRESS : BONE;
        const warm = Math.min(1, Math.max(0, (tight - 4.5) / 2));
        const hot = Math.min(1, Math.max(0, (tight - 6.3) / 0.9));
        c[i * 3] = (base.r + (AMBER.r - base.r) * warm) * (1 - hot) + RED.r * 1.5 * hot;
        c[i * 3 + 1] = (base.g + (AMBER.g - base.g) * warm) * (1 - hot) + RED.g * hot;
        c[i * 3 + 2] = (base.b + (AMBER.b - base.b) * warm) * (1 - hot) + RED.b * hot;
        if (heat && tight >= 6.5) {
          const k = (Math.min(heat.h - 1, z | 0) * heat.w + Math.min(heat.w - 1, x | 0)) * 4;
          const v = Math.min(255, heat.data[k + 3] + (tight - 6) * 26);
          heat.data[k] = 255;
          heat.data[k + 1] = 52;
          heat.data[k + 2] = 20;
          heat.data[k + 3] = v;
        }
      }
      people.instanceMatrix.needsUpdate = shades.instanceMatrix.needsUpdate = true;
      people.instanceColor!.needsUpdate = true;
      if (heat) heat.texture.needsUpdate = true;
    }

    const talking = this.speaking && this.time >= this.speaking[0] && this.time <= this.speaking[1];
    for (const ring of this.rings) {
      const u = (this.clock * 0.42 + ring.userData.lag) % 1;
      const size = 1 + u * 15;
      ring.scale.setScalar(size);
      const paint = ring.material as THREE.MeshBasicMaterial;
      paint.color.set(this.good ? "#5fd9bd" : "#ffb45e");
      paint.opacity = talking ? (1 - u) ** 1.6 * 0.75 : 0;
    }
    this.rain.visible = this.raining && this.time >= 5;
    if (this.rain.visible && !this.o.still) {
      const p = this.rain.geometry.attributes.position as THREE.BufferAttribute;
      const a = p.array as Float32Array;
      for (let i = 0; i < a.length; i += 6) {
        const fall = 26 * dt;
        a[i + 1] -= fall;
        a[i + 4] -= fall;
        if (a[i + 1] < 0) {
          a[i + 1] += 26;
          a[i + 4] += 26;
        }
      }
      p.needsUpdate = true;
    }
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);

    if (this.o.onTags) {
      const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
      const v = new THREE.Vector3();
      this.o.onTags(
        this.tags.map((t) => {
          v.set(t.x, t.y, t.z).project(this.camera);
          return { id: t.id, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, shown: v.z < 1 };
        }),
      );
    }
  }

  dispose() {
    cancelAnimationFrame(this.request);
    this.controls?.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const paint = mesh.material as THREE.Material | THREE.Material[] | undefined;
      for (const p of Array.isArray(paint) ? paint : paint ? [paint] : []) {
        (p as THREE.MeshBasicMaterial).map?.dispose();
        p.dispose();
      }
    });
    this.renderer.dispose();
  }
}
