import {
  AmbientLight, BoxGeometry, Color, DirectionalLight, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import { column, SIZE } from "./citadel-map";

// The SVG's isometric projection as a camera: 580 drawing units across, 31.11 to a block.
const VIEW = 580 / 31.11, TILT = Math.asin(12.5 / 22), UNIT = 21 / (31.11 * Math.cos(TILT));
const CENTER = SIZE / 2;

const THEME = {
  light: { wall: "#8a8fff", stair: "#e9e2ff", rock: "#4a43b8", glow: "#f59e0b", shade: "#8b7bff", ambient: 2.6, sun: 2.7 },
  dark: { wall: "#7479f7", stair: "#d9ccff", rock: "#2f2a80", glow: "#fbbf24", shade: "#7c6cff", ambient: 1.5, sun: 2.5 },
};

/** Draws the citadel into a canvas. Returns a function that stops it and frees the GPU memory. */
export function startCitadel(canvas: HTMLCanvasElement, box: HTMLElement, onReady: () => void, onLost: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new Scene(), world = new Group();
  scene.add(world);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const focus = new Vector3(0, 2.12 * UNIT, 0);
  camera.position.copy(focus).add(new Vector3(Math.SQRT1_2 * Math.cos(TILT), Math.sin(TILT), Math.SQRT1_2 * Math.cos(TILT)).multiplyScalar(40));
  camera.lookAt(focus);

  const ambient = new AmbientLight("#ffffff"), sun = new DirectionalLight("#ffffff");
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
  // Loose blocks circle it slowly.
  const loose = Array.from({ length: 9 }, (_, n) => {
    const b = new Mesh(cube, n % 4 === 1 ? stairMat : wallMat);
    b.scale.setScalar(0.35 + ((n * 5) % 7) * 0.09);
    scene.add(b);
    return { b, angle: (n / 9) * Math.PI * 2, radius: 8.6 + (n % 3) * 0.5, y: -2 + ((n * 4) % 9) * 1.15, speed: 0.05 + (n % 3) * 0.012 };
  });

  const paint = () => {
    const t = document.documentElement.classList.contains("dark") ? THEME.dark : THEME.light;
    wallMat.color = new Color(t.wall); stairMat.color = new Color(t.stair); rockMat.color = new Color(t.rock); glowMat.color = new Color(t.glow);
    // Shadows are lit indigo, so shaded walls stay in colour instead of going grey.
    ambient.color = new Color(t.shade); ambient.intensity = t.ambient; sun.intensity = t.sun;
  };
  paint();
  const themeWatch = new MutationObserver(paint);
  themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  const resize = () => {
    const { width, height } = box.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const unit = VIEW / Math.min(width, height) / 2;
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

  let frame = 0, last = 0, time = 0, shown = false, visible = true;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    const px = MathUtils.clamp(pointer.x, -1.5, 1.5), py = MathUtils.clamp(pointer.y, -1.5, 1.5);
    // Starts in the SVG's exact pose, then begins to sway.
    world.rotation.y = MathUtils.damp(world.rotation.y, Math.sin(time * 0.35) * 0.16 + px * 0.16, 2.5, dt);
    world.position.y = Math.sin(time * 0.7) * 0.18;
    sun.position.set(-7 + px * 5, 15 + py * 2, 12 - px * 3);

    ray.setFromCamera(pointer, camera);
    const aimed = over && ray.ray.intersectPlane(ground, hit);
    if (aimed) world.worldToLocal(hit);
    // One ripple runs out from the tower when the scene first appears.
    const wave = time * 9;
    const raise = (list: typeof cols, mesh: InstancedMesh) => {
      list.forEach((c, n) => {
        const near = aimed ? Math.max(0, 1 - Math.hypot(c.x - hit.x, c.z - hit.z) / 3) : 0;
        const ripple = Math.max(0, 1 - Math.abs(Math.hypot(c.x, c.z) - wave + 2) / 1.6);
        c.lift = MathUtils.damp(c.lift, near * near * 1.5 + ripple * 0.9, 7, dt);
        place(mesh, n, c.x, c.z, 0, c.top + c.lift);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    raise(walls, wallMesh); raise(stairs, stairMesh);
    for (const l of loose) {
      const a = l.angle + time * l.speed;
      l.b.position.set(Math.cos(a) * l.radius, l.y + Math.sin(time * 0.6 + l.angle) * 0.3, Math.sin(a) * l.radius);
      l.b.rotation.set(time * 0.2 + l.angle, time * 0.25, 0);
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
    [cube, wallMat, stairMat, rockMat, glowMat].forEach((x) => x.dispose());
    renderer.dispose();
  };
}
