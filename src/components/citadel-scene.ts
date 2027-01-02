import {
  BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, Plane, PointLight, Quaternion, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, Euler,
} from "three";
import { breathe, fitSharp, lastPace } from "@/lib/pace";
import { clamp, mix, soft } from "@/lib/story-path";
import { column, SIZE, type View } from "./citadel-map";
import { CODE_LOGOS, paintLogo } from "./code-logos";
import { prepare } from "./prepare";

// The SVG's isometric projection as a camera: 580 drawing units across, 31.11 to a block.
const VIEW = 580 / 31.11, TILT = Math.asin(12.5 / 22), UNIT = 21 / (31.11 * Math.cos(TILT));
const CENTER = SIZE / 2;

const THEME = {
  light: { wall: "#8b90ff", stair: "#f1ebff", rock: "#4a42c4", glow: "#f59e0b", sky: "#cfcaff", ground: "#5a48ff", fill: 2.7, sun: 2.3 },
  dark: { wall: "#757bfa", stair: "#e2d8ff", rock: "#2f2a86", glow: "#fbbf24", sky: "#a9a6ff", ground: "#3323d6", fill: 1.9, sun: 2 },
};

/** The stairs from the bottom up, then the top of the tower, as [z, height]. */
const PATH = [...Array.from({ length: (SIZE - 1) / 2 }, (_, n) => [SIZE - n - 0.5 - CENTER, (n + 1) * 1.5] as const), [0, 14] as const];

/** Draws the citadel into a canvas. Gives back a function that stops it and frees the GPU memory. It is built in small steps, so the page can answer in between. */
export async function startCitadel(canvas: HTMLCanvasElement, box: HTMLElement, view: View, onReady: () => void, onLost: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0x000000, 0); // Said aloud, because clearing before the first picture would otherwise leave it black.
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
    .flatMap(({ i, j }) => { const c = column(i, j); return c ? [{ ...c, x: i + 0.5 - CENTER, z: j + 0.5 - CENTER, lift: 0, up: 1 }] : []; });
  const walls = cols.filter((c) => !c.stair), stairs = cols.filter((c) => c.stair);

  const m = new Matrix4();
  /** `up` is how much of this block stands: it comes up from below and grows to its size on the way. */
  const place = (mesh: InstancedMesh, n: number, x: number, z: number, from: number, to: number, up = 1) => {
    const wide = Math.min(1, up * 1.4) || 1e-4; mesh.setMatrixAt(n, m.makeScale(wide, (to - from) * up * UNIT || 1e-4, wide).setPosition(x, (((from + to) / 2) * up - (1 - up) * 5) * UNIT, z));
  };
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
  const windows: Mesh[] = [];
  for (const side of [-1.15, 0.85]) for (const y of [7.75, 9.05]) for (const face of [0, 1]) {
    const w = new Mesh(cube, glowMat), along = side + 0.15;
    w.scale.set(face ? 0.04 : 0.3, 0.7 * UNIT, face ? 0.3 : 0.04);
    w.position.set(face ? 1.5 : along, y * UNIT, face ? along : 1.5);
    world.add(w); windows.push(w);
  }
  // The block that climbs. It lights the stairs around it as it goes.
  const hero = new Mesh(cube, glowMat), lamp = new PointLight("#ffb020", 0, 7, 1.4);
  hero.scale.setScalar(0.62); hero.castShadow = true;
  world.add(hero, lamp);
  // The languages taught here float round it as blocks. They keep their brand colours whatever the theme,
  // so they aren't lit: each face is shaded by hand, lighter on the left as in the drawing.
  const logoTex: CanvasTexture[] = [], logoMats: MeshBasicMaterial[] = [], MANY = CODE_LOGOS.length;
  const painted: CanvasTexture[] = [];
  for (const logo of CODE_LOGOS) { const map = new CanvasTexture(paintLogo(logo)); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; logoTex.push(map); painted.push(map); await breathe(); }
  const turned = (n: number, by: number) => { const map = painted[n]!.clone(); map.center.set(0.5, 0.5); map.rotation = by; logoTex.push(map); return map; };
  const loose = CODE_LOGOS.map((_, n) => {
    // The sides turned away from us carry another language: the one of the next block but two. In each part of the story three
    // blocks roll over once and pass their languages on among themselves, so all nine are always there.
    const next = (n + 3) % MANY, front = painted[n]!, side = turned(next, Math.PI), under = turned(next, -Math.PI / 2);
    const mats = [front, side, front, under, front, side].map((map) => new MeshBasicMaterial({ map })); logoMats.push(...mats);
    const b = new Mesh(cube, mats); scene.add(b);
    return { b, mats, size: 1.05 + ((n * 5) % 4) * 0.15, angle: (n / MANY) * Math.PI * 2, out: 8.6 + (n % 3) * 0.5, y: -2 + ((n * 4) % 9) * 1.15, part: n % 3, late: Math.floor(n / 3) * 0.16 };
  });
  // Each face is shaded by the way it looks: +x is seen on the right, +z on the left, +y on top.
  const FACES = [new Vector3(1, 0, 0), new Vector3(-1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, -1, 0), new Vector3(0, 0, 1), new Vector3(0, 0, -1)];
  const lit = (v: Vector3) => v.x * v.x * 0.62 + v.y * v.y * (v.y > 0 ? 1 : 0.4) + v.z * v.z * (v.z > 0 ? 0.92 : 0.5);
  const ACROSS = new Vector3(1, 0, -1).normalize(), roll = new Quaternion(), rock = new Quaternion(), lean = new Euler(), look = new Vector3();

  const paint = () => {
    const t = document.documentElement.classList.contains("dark") ? THEME.dark : THEME.light;
    wallMat.color = new Color(t.wall); stairMat.color = new Color(t.stair); rockMat.color = new Color(t.rock); glowMat.color = new Color(t.glow);
    // Light from below is indigo, so shaded walls stay in colour instead of going grey.
    ambient.color = new Color(t.sky); ambient.groundColor = new Color(t.ground); ambient.intensity = t.fill; sun.intensity = t.sun;
  };
  paint();
  const themeWatch = new MutationObserver(paint);
  themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  // How far the window reaches to both sides, in the canvas's own measure (-1 to 1): the canvas is wider than what is seen of it.
  let left = -1, right = 1;
  const resize = () => {
    const { width, height, left: x } = box.getBoundingClientRect();
    if (!width || !height) return;
    left = Math.max(-1, (-x / width) * 2 - 1, innerWidth >= 1024 ? -0.78 : -1); right = Math.min(1, ((document.documentElement.clientWidth - x) / width) * 2 - 1);
    renderer.setPixelRatio(fitSharp(width, height, { dots: 3.2e6 }));
    renderer.setSize(width, height, false);
    // The canvas spills past its place in the layout, so nothing is cut off. The scale follows the place itself.
    const unit = VIEW / Math.min(box.parentElement!.clientWidth, box.parentElement!.clientHeight) / 2;
    camera.left = -width * unit; camera.right = width * unit; camera.top = height * unit; camera.bottom = -height * unit;
    camera.updateProjectionMatrix();
  };
  // A canvas is empty from the moment it gets a new size, so that waits until the next picture is about to be drawn.
  let stale = false, share = lastPace();
  const sizeWatch = new ResizeObserver(() => { stale = true; });
  sizeWatch.observe(box);
  resize();

  // The pointer turns the citadel a little, moves the sun, and raises the blocks beneath it.
  const pointer = new Vector2(), hand = new Vector2(), ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), -3 * UNIT), hit = new Vector3();
  let over = false;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = box.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    over = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
  };
  addEventListener("pointermove", onMove, { passive: true });

  await prepare(renderer, scene, camera, { pictures: painted });

  // When the last strike was. The blocks ripple half a second later, and one ripple runs out when the scene first appears.
  let struck = -0.5, strikes = view.strikes, landed = view.landed, settled = 0, stood = -1;
  let frame = 0, last = 0, time = 0, shown = false, visible = true;
  const draw = (now: number) => {
    // The scene around it keeps watch over how much this device can draw.
    if (share !== lastPace()) { share = lastPace(); stale = true; if (!share) { onLost(); return; } }
    frame = requestAnimationFrame(draw);
    if (stale) { stale = false; resize(); }
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now; time += dt;
    // While the page is still opening there is nothing of it to see.
    if (view.built <= 0) { if (stood !== 0) { stood = 0; renderer.clear(); } if (!shown) { shown = true; onReady(); } return; }
    hand.x = MathUtils.damp(hand.x, MathUtils.clamp(pointer.x, -1.5, 1.5), 3, dt); hand.y = MathUtils.damp(hand.y, MathUtils.clamp(pointer.y, -1.5, 1.5), 3, dt); const px = hand.x, py = hand.y;
    // It stands still until the block has landed on its stair, and only then begins to float.
    settled = MathUtils.damp(settled, view.landed ? 1 : 0, view.landed ? 0.8 : 3, dt); if (view.landed && !landed) struck = time - 0.2; landed = view.landed;
    // Starts in the SVG's exact pose, then begins to sway.
    world.rotation.y = MathUtils.damp(world.rotation.y, view.turn + (Math.sin(time * 0.35) * 0.07 + px * 0.12) * settled, 6, dt);
    aimCamera();
    world.position.y = Math.sin(time * 0.7) * 0.16 * settled;
    sun.position.set(-7 + px * 5, 15 + py * 2, 12 - px * 3);
    if (stood !== view.built) {
      stood = view.built; cols.forEach((c, n) => { c.up = soft(0, 1, stood * 1.7 - (Math.hypot(c.x, c.z) / 9 + (c.stair ? 0.1 : 0)) * 0.7); place(rockMesh, n, c.x, c.z, c.bottom, 0, c.up); }); rockMesh.instanceMatrix.needsUpdate = true;
      windows.forEach((w) => { w.visible = stood > 0.96; });
    }

    ray.setFromCamera(pointer, camera);
    const aimed = over && ray.ray.intersectPlane(ground, hit);
    if (aimed) world.worldToLocal(hit);
    if (view.strikes > strikes && time - struck > 0.6) struck = time;
    strikes = view.strikes;
    const since = Math.max(0, time - struck), nod = struck < 0 ? 0 : since * 2.2 * Math.exp(1 - since * 2.2), wave = (since - 0.5) * 7, high = struck < 0 ? 0.9 : 1.25;
    const raise = (list: typeof cols, mesh: InstancedMesh) => {
      list.forEach((c, n) => {
        const near = aimed ? Math.max(0, 1 - Math.hypot(c.x - hit.x, c.z - hit.z) / 3) : 0;
        const ripple = Math.max(0, 1 - Math.abs(Math.hypot(c.x, c.z) - wave + 2) / 2.2);
        c.lift = MathUtils.damp(c.lift, near * near * 1.5 + ripple * high, 7, dt);
        place(mesh, n, c.x, c.z, 0, c.top + c.lift, c.up);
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
    lamp.intensity = (9 + climb * 2 + Math.sin(time * 2.2) * 1.2) * settled; hero.visible = view.landed;
    world.updateMatrixWorld(); hit.set(0, PATH[0]![1] * UNIT + 0.31, PATH[0]![0]); world.localToWorld(hit).project(camera); const wide = box.clientWidth, tall = box.clientHeight;
    view.seat = { x: (hit.x * wide) / 2, y: (-hit.y * tall) / 2, turn: world.rotation.y };
    // The language blocks go round with the citadel. At first they float about loosely. As the block climbs they come into line
    // one after another, until all nine stand in one even circle. When the block arrives they draw back a little, as in a breath.
    const halfW = camera.right / camera.zoom, halfH = camera.top / camera.zoom, near = 1 / Math.sqrt(view.zoom);
    loose.forEach((l, n) => {
      const calm = soft(0, 1, (view.climb / 6) * 1.5 - (n / MANY) * 0.5), a = l.angle - world.rotation.y + time * 0.045, front = Math.cos(a - Math.PI / 4), r = mix(l.out, 8.9, calm) * mix(1, near, calm) * (1 + nod * 0.03);
      const y = mix(l.y, focus.y + view.rise * UNIT * 0.7 - front * 4.3 * near, calm) + Math.sin(time * 0.55 + l.angle * 3) * 0.2; l.b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      // They bob and sway but keep their logos turned towards the camera.
      lean.set(Math.sin(time * 0.45 + l.angle) * 0.15, Math.sin(time * 0.36 + l.angle * 2) * 0.28, Math.sin(time * 0.4 + l.angle) * 0.1); rock.setFromEuler(lean);
      l.b.quaternion.copy(rock).multiply(roll.setFromAxisAngle(ACROSS, Math.PI * soft(0.15 + l.late, 1.45 + l.late, view.climb - l.part * 2)));
      FACES.forEach((f, k) => l.mats[k]!.color.setScalar(lit(look.copy(f).applyQuaternion(l.b.quaternion))));
      // Towards the words and at the edge of the picture they shrink away, so none is ever cut in half.
      hit.copy(l.b.position).project(camera); const room = Math.min((hit.x - left) * halfW, (right - hit.x) * halfW, (1 - Math.abs(hit.y)) * halfH);
      const grown = soft(0.85, 1.5, room) * clamp(view.built * 2.4 - 1 - (n / MANY) * 0.4); l.b.visible = grown > 0.1; l.b.scale.setScalar(l.size * mix(1, near, calm) * grown);
    });
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady(); }
  };
  // Nothing is drawn while it's off screen or the tab is hidden, to spare batteries.
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && share) { last = performance.now(); frame = requestAnimationFrame(draw); }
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
    [cube, wallMat, stairMat, rockMat, glowMat, ...logoMats, ...logoTex].forEach((x) => x.dispose());
    renderer.dispose();
  };
}
