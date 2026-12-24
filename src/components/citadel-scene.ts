import {
  BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, Plane, PlaneGeometry, PointLight, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { column, SIZE, type View } from "./citadel-map";
import { CODE_LOGOS, paintLogo } from "./code-logos";

// The SVG's isometric projection as a camera: 580 drawing units across, 31.11 to a block.
const VIEW = 580 / 31.11, TILT = Math.asin(12.5 / 22), UNIT = 21 / (31.11 * Math.cos(TILT));
const CENTER = SIZE / 2;

const THEME = {
  light: { wall: "#8b90ff", stair: "#f1ebff", rock: "#4a42c4", glow: "#f59e0b", sky: "#cfcaff", ground: "#5a48ff", fill: 2.7, sun: 2.3 },
  dark: { wall: "#757bfa", stair: "#e2d8ff", rock: "#2f2a86", glow: "#fbbf24", sky: "#a9a6ff", ground: "#3323d6", fill: 1.9, sun: 2 },
};

/** The stairs from the bottom up, then the top of the tower, as [z, height]. */
const PATH = [...Array.from({ length: (SIZE - 1) / 2 }, (_, n) => [SIZE - n - 0.5 - CENTER, (n + 1) * 1.5] as const), [0, 14] as const];

/** Light standing on its foot: brightest at the bottom and in the middle, gone at the edges. */
function paintBeam() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256;
  const g = c.getContext("2d")!, img = g.createImageData(64, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
    const off = (x - 31.5) / 32, n = (y * 64 + x) * 4;
    img.data[n] = img.data[n + 1] = img.data[n + 2] = 255;
    img.data[n + 3] = 255 * Math.exp(-off * off * 5) * (1 - Math.abs(off)) * (y / 255) ** 1.3 * Math.min(1, ((255 - y) / 34) * (1 - off * off));
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Draws the citadel into a canvas. Returns a function that stops it and frees the GPU memory. */
export function startCitadel(canvas: HTMLCanvasElement, box: HTMLElement, view: View, onReady: () => void, onLost: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new Scene(), world = new Group();
  scene.add(world);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const focus = new Vector3(0, 2.12 * UNIT, 0);
  const aimCamera = () => {
    const t = TILT + view.tilt;
    camera.position.set(focus.x + Math.SQRT1_2 * Math.cos(t) * 40, focus.y + view.rise * UNIT + Math.sin(t) * 40, focus.z + Math.SQRT1_2 * Math.cos(t) * 40);
    camera.lookAt(focus.x, focus.y + view.rise * UNIT, focus.z);
    if (camera.zoom !== view.zoom) { camera.zoom = view.zoom; camera.updateProjectionMatrix(); }
  };
  aimCamera();

  const ambient = new HemisphereLight(), sun = new DirectionalLight("#ffffff");
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -10, near: 1, far: 60 });
  scene.add(ambient, sun);

  const cube = new BoxGeometry(1, 1, 1);
  const wallMat = new MeshLambertMaterial(), stairMat = new MeshLambertMaterial(), rockMat = new MeshLambertMaterial(), glowMat = new MeshBasicMaterial();
  const cols = Array.from({ length: SIZE * SIZE }, (_, n) => ({ i: Math.floor(n / SIZE), j: n % SIZE }))
    .flatMap(({ i, j }) => { const c = column(i, j); return c ? [{ ...c, x: i + 0.5 - CENTER, z: j + 0.5 - CENTER, lift: 0 }] : []; });
  const walls = cols.filter((c) => !c.stair), stairs = cols.filter((c) => c.stair);

  const m = new Matrix4();
  const place = (mesh: InstancedMesh, n: number, x: number, z: number, from: number, to: number) =>
    mesh.setMatrixAt(n, m.makeScale(1, (to - from) * UNIT, 1).setPosition(x, ((from + to) / 2) * UNIT, z));
  const build = (list: typeof cols, mat: MeshLambertMaterial) => {
    const mesh = new InstancedMesh(cube, mat, list.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  };
  const wallMesh = build(walls, wallMat), stairMesh = build(stairs, stairMat), rockMesh = build(cols, rockMat);
  cols.forEach((c, n) => place(rockMesh, n, c.x, c.z, c.bottom, 0));

  // Lit windows on the two visible sides of the keep.
  for (const side of [-1.15, 0.85]) for (const y of [7.75, 9.05]) for (const face of [0, 1]) {
    const w = new Mesh(cube, glowMat), along = side + 0.15;
    w.scale.set(face ? 0.04 : 0.3, 0.7 * UNIT, face ? 0.3 : 0.04);
    w.position.set(face ? 1.5 : along, y * UNIT, face ? along : 1.5);
    world.add(w);
  }
  // The block that climbs. It lights the stairs around it as it goes.
  const hero = new Mesh(cube, glowMat), lamp = new PointLight("#ffb020", 0, 7, 1.4);
  hero.scale.setScalar(0.62); hero.castShadow = true;
  world.add(hero, lamp);
  // The languages taught here float round it as blocks. They keep their brand colours whatever the theme,
  // so they aren't lit: each face is shaded by hand, lighter on the left as in the drawing.
  const SHADE = [0.62, 0.62, 1, 0.4, 0.92, 0.5]; // +x (seen on the right), -x, +y, -y, +z (seen on the left), -z
  const logoTex: CanvasTexture[] = [], logoMats: MeshBasicMaterial[] = [];
  const loose = CODE_LOGOS.map((logo, n) => {
    const map = new CanvasTexture(paintLogo(logo));
    map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    const mats = SHADE.map((k) => new MeshBasicMaterial({ map, color: new Color(k, k, k) }));
    logoTex.push(map); logoMats.push(...mats);
    const b = new Mesh(cube, mats);
    b.scale.setScalar(1.05 + ((n * 5) % 4) * 0.15);
    scene.add(b);
    return { b, angle: (n / CODE_LOGOS.length) * Math.PI * 2, radius: 8.6 + (n % 3) * 0.5, y: -2 + ((n * 4) % 9) * 1.15, speed: 0.05 + (n % 3) * 0.012 };
  });

  // The beam on the tower always faces the camera, so it stands outside the part that turns.
  const beamTex = new CanvasTexture(paintBeam()), beamShape = new PlaneGeometry(1, 1), beam = new Group();
  const shaft = (color: string, width: number) => {
    const mat = new MeshBasicMaterial({ map: beamTex, color, transparent: true, depthWrite: false }), light = new Mesh(beamShape, mat);
    light.scale.set(width, 9, 1); light.position.y = 3.7; beam.add(light);
    return { mat, light, width };
  };
  const glow = shaft("#818cf8", 4.6), core = shaft("#fbbf24", 0.85);
  beam.rotation.y = Math.PI / 4;
  scene.add(beam);

  const paint = () => {
    const t = document.documentElement.classList.contains("dark") ? THEME.dark : THEME.light;
    wallMat.color = new Color(t.wall); stairMat.color = new Color(t.stair); rockMat.color = new Color(t.rock); glowMat.color = new Color(t.glow);
    // Light from below is indigo, so shaded walls stay in colour instead of going grey.
    ambient.color = new Color(t.sky); ambient.groundColor = new Color(t.ground); ambient.intensity = t.fill; sun.intensity = t.sun;
  };
  paint();
  const themeWatch = new MutationObserver(paint);
  themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  const resize = () => {
    const { width, height } = box.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    // The canvas spills past its place in the layout, so nothing is cut off. The scale follows the place itself.
    const unit = VIEW / Math.min(box.parentElement!.clientWidth, box.parentElement!.clientHeight) / 2;
    camera.left = -width * unit; camera.right = width * unit; camera.top = height * unit; camera.bottom = -height * unit;
    camera.updateProjectionMatrix();
  };
  const sizeWatch = new ResizeObserver(resize);
  sizeWatch.observe(box);
  resize();

  // The pointer turns the citadel a little, moves the sun, and raises the blocks beneath it.
  const pointer = new Vector2(), ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), -3 * UNIT), hit = new Vector3();
  let over = false;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = box.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    over = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
  };
  addEventListener("pointermove", onMove, { passive: true });

  // When the beam last struck. The blocks ripple half a second later, and one ripple runs out when the scene first appears.
  let struck = -0.5, strikes = view.strikes, spin = 0;
  let frame = 0, last = 0, time = 0, shown = false, visible = true;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    const px = MathUtils.clamp(pointer.x, -1.5, 1.5), py = MathUtils.clamp(pointer.y, -1.5, 1.5);
    // Starts in the SVG's exact pose, then begins to sway.
    world.rotation.y = MathUtils.damp(world.rotation.y, view.turn + Math.sin(time * 0.35) * 0.12 + px * 0.14, 4, dt);
    aimCamera();
    world.position.y = Math.sin(time * 0.7) * 0.18;
    sun.position.set(-7 + px * 5, 15 + py * 2, 12 - px * 3);

    ray.setFromCamera(pointer, camera);
    const aimed = over && ray.ray.intersectPlane(ground, hit);
    if (aimed) world.worldToLocal(hit);
    if (view.strikes > strikes && time - struck > 0.6) struck = time;
    strikes = view.strikes;
    const kick = struck < 0 ? 0 : Math.exp(-(time - struck) * 1.7), wave = (time - struck - 0.5) * 9, high = struck < 0 ? 0.9 : 1.7;
    // Faint while Aethria stands in it, gone while the block climbs, and back at the top.
    const idle = Math.max(0, 1 - view.climb * 2.5, (view.climb - 5.6) * 2.5) * (0.42 + Math.sin(time * 1.3) * 0.06);
    beam.position.y = world.position.y + 14 * UNIT;
    glow.mat.opacity = Math.min(1, idle + kick); glow.light.scale.x = glow.width * (1 + kick * 0.8);
    core.mat.opacity = Math.min(1, idle * 0.7 + kick * 1.4); core.light.scale.x = core.width * (1 + kick);
    const raise = (list: typeof cols, mesh: InstancedMesh) => {
      list.forEach((c, n) => {
        const near = aimed ? Math.max(0, 1 - Math.hypot(c.x - hit.x, c.z - hit.z) / 3) : 0;
        const ripple = Math.max(0, 1 - Math.abs(Math.hypot(c.x, c.z) - wave + 2) / 1.6);
        c.lift = MathUtils.damp(c.lift, near * near * 1.5 + ripple * high, 7, dt);
        place(mesh, n, c.x, c.z, 0, c.top + c.lift);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    raise(walls, wallMesh); raise(stairs, stairMesh);
    // Between steps the block jumps in an arc, and tips over once on the way.
    const climb = MathUtils.clamp(view.climb, 0, PATH.length - 1), from = Math.min(Math.floor(climb), PATH.length - 2), f = climb - from, go = f * f * (3 - 2 * f);
    const [z0, y0] = PATH[from]!, [z1, y1] = PATH[from + 1]!, under = cols.find((c) => c.x === 0 && c.z === (f < 0.5 ? z0 : z1));
    hero.position.set(0, (MathUtils.lerp(y0, y1, go) + Math.sin(f * Math.PI) * 1.9 + (f === 0 ? (under?.lift ?? 0) : 0)) * UNIT + 0.31, MathUtils.lerp(z0, z1, go));
    hero.rotation.x = -go * Math.PI / 2;
    lamp.position.copy(hero.position); lamp.position.y += 0.7;
    lamp.intensity = 9 + climb * 2 + Math.sin(time * 2.2) * 1.2;
    // A strike sends the language blocks flying round.
    spin += dt * kick * 2.4;
    for (const l of loose) {
      const a = l.angle + time * l.speed + spin, r = l.radius * (1 + kick * 0.1);
      l.b.position.set(Math.cos(a) * r, l.y + Math.sin(time * 0.6 + l.angle) * 0.3, Math.sin(a) * r);
      // They bob and sway but keep their logos turned towards the camera.
      l.b.rotation.set(Math.sin(time * 0.5 + l.angle) * 0.18, Math.sin(time * 0.4 + l.angle * 2) * 0.35, Math.sin(time * 0.45 + l.angle) * 0.12);
    }
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady(); }
  };
  // Nothing is drawn while it's off screen or the tab is hidden, to spare batteries.
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); }
  };
  const seen = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; run(); });
  seen.observe(box);
  document.addEventListener("visibilitychange", run);
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", run);
    canvas.removeEventListener("webglcontextlost", lost);
    seen.disconnect(); sizeWatch.disconnect(); themeWatch.disconnect();
    [wallMesh, stairMesh, rockMesh].forEach((x) => x.dispose());
    [cube, wallMat, stairMat, rockMat, glowMat, beamTex, beamShape, glow.mat, core.mat, ...logoMats, ...logoTex].forEach((x) => x.dispose());
    renderer.dispose();
  };
}
