import type { Camera, Scene, Texture, WebGLRenderer, WebGLRenderTarget } from "three";
import { breathe } from "@/lib/pace";

/**
 * Gets a scene ready before its first picture. Left alone, the graphics programs are made and the pictures handed over in the
 * very moment something is first drawn, and until that is done the page answers nobody. Here the programs are made on the side,
 * and the pictures go over one at a time. `target` is where it will be drawn, if that isn't the canvas.
 */
export async function prepare(renderer: WebGLRenderer, scene: Scene, camera: Camera, { pictures = [], target = null }: { pictures?: Texture[]; target?: WebGLRenderTarget | null } = {}) {
  // Asking a program for its mistakes makes the page wait until it is finished. That is for us while building, not for visitors.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  for (const one of pictures) { renderer.initTexture(one); await breathe(); }
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); const made = renderer.compileAsync(scene, camera); renderer.setRenderTarget(was);
  await Promise.race([made, new Promise((go) => setTimeout(go, 4000))]); await breathe();
}
