import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, MathUtils, Object3D, type PerspectiveCamera, PlaneGeometry, type Scene, type ShaderMaterial, Vector3 } from "three";
import type { Petal, Stage } from "@/lib/petal-flight";
import type { SakuraView } from "@/lib/sakura-physics";

/** A petal is never flat: a shallow cup, a slight arch along it, and a little twist. */
export function petalShape(): BufferGeometry {
  const g = new PlaneGeometry(1, 1, 5, 4), p = g.attributes.position as Float32BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (0.25 - x * x) * 0.28 + Math.cos(y * Math.PI) * 0.14 + x * y * 0.22); }
  g.computeVertexNormals(); return g;
}

/**
 * Draws the flock in two pictures: one behind the citadel and the words, one in front of them. Any petal can be in either,
 * so those in the circle really pass behind the citadel and come round in front of it.
 */
export function layPetals(petals: Petal[], back: Scene, front: Scene, make: () => ShaderMaterial, size = 1) {
  const one = new Object3D(), layers = [back, front].map((scene) => {
    const shape = petalShape(), mat = make(), n = petals.length, mesh = new InstancedMesh(shape, mat, n), dyn = (k: number) => { const a = new InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(DynamicDrawUsage); return a; }, tile = dyn(2), state = dyn(4);
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage); shape.setAttribute("aTile", tile); shape.setAttribute("aState", state); scene.add(mesh); return { shape, mat, mesh, tile, state, count: 0 };
  });
  return {
    mats: layers.map((l) => l.mat),
    draw(time: number, eye: number) {
      for (const l of layers) l.count = 0;
      for (const p of petals) {
        if (p.seen <= 0.004) continue; const l = layers[p.front ? 1 : 0]!, i = l.count++, far = Math.max(0.8, eye - p.z), sharp = eye + 0.3, rush = Math.min(1, p.rush * 0.3);
        one.position.set(p.x, p.y, p.z); one.rotation.set(p.rx, p.ry, p.rz); one.scale.setScalar(p.size * size * (0.72 + 0.28 * Math.min(1, p.seen * 1.4))); one.updateMatrix(); l.mesh.setMatrixAt(i, one.matrix);
        // Only what is far from the citadel's distance is out of focus. Near the eye, speed draws it out a little.
        const blur = p.z > 1.7 ? MathUtils.smoothstep(p.z, 1.7, 4.3) * 0.98 : Math.min(1, (Math.abs(far - sharp) / sharp) * 0.48) * (1 - p.held), streak = p.z > 1.9 ? MathUtils.smoothstep(p.z, 1.9, 4.4) * (0.35 + rush * 0.6) : rush * 0.25;
        l.tile.setXY(i, p.variant % 4, 1 - Math.floor(p.variant / 4)); l.state.setXYZW(i, p.seen, blur, streak, p.tint);
      }
      for (const l of layers) { l.mesh.count = l.count; l.mesh.instanceMatrix.needsUpdate = l.tile.needsUpdate = l.state.needsUpdate = true; l.mat.uniforms.uTime!.value = time; }
    },
    dispose() { for (const l of layers) { l.shape.dispose(); l.mat.dispose(); l.mesh.dispose(); } },
  };
}

/** Where the citadel stands, so the circle of petals can be laid round it whatever the size of the window. */
export function findCitadel(camera: PerspectiveCamera, host: HTMLElement, view: SakuraView, stage: Stage) {
  let x = 0, y = 0, block = 0, w = 1, h = 1; const ray = new Vector3(), eye = new Vector3();
  return {
    /** Reads the layout. Only needed when the window changes. */
    measure() {
      const a = host.getBoundingClientRect(), c = view.citadel?.place.getBoundingClientRect(); w = Math.max(1, a.width); h = Math.max(1, a.height); if (!c) { x = w * 0.72; y = h / 2; block = h / 24; return; }
      x = c.left - a.left + c.width / 2; y = c.top - a.top + c.height / 2; block = Math.min(c.width, c.height) / (580 / 31.11);
    },
    /** Lays the circle level with the ground the citadel stands on, seen from the same height as the citadel is. */
    place() {
      const v = view.citadel?.view, zoom = v?.zoom ?? 1, tilt = Math.asin(12.5 / 22) + (v?.tilt ?? 0), deep = -0.25, wide = Math.min(10.4 * block * zoom, x - 14, w - x - 14);
      const down = y + ((2.12 + (v?.rise ?? 0)) * 0.82 - 0.2) * Math.cos(tilt) * block * zoom; ray.set((x / w) * 2 - 1, 1 - (down / h) * 2, 0.5).unproject(camera); eye.copy(camera.position); ray.sub(eye); const t = (deep - eye.z) / ray.z;
      stage.at.x = eye.x + ray.x * t; stage.at.y = eye.y + ray.y * t; stage.at.z = deep; stage.lean = tilt; stage.radius = (wide / h) * 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * (eye.z - deep);
    },
  };
}
