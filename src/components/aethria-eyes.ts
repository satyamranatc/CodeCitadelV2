import type { FaceLandmarker, GestureRecognizer, ImageSegmenter, PoseLandmarker } from "@mediapipe/tasks-vision";
import { gazeOf } from "@/lib/gaze";
import type { RawHand } from "@/lib/hands";
import type { Dot, Head } from "@/lib/sight";

/** The looking itself. It runs in a worker of its own, or on the page where a browser can't do that. */
const AT = "https://storage.googleapis.com/mediapipe-models";
const MODELS = {
  hands: `${AT}/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task`, face: `${AT}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
  body: `${AT}/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`, man: `${AT}/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite`,
};
export type Sense = keyof typeof MODELS;
/** Only points and an outline ever leave this file. The picture itself is thrown away after each look. */
export interface Found { hands?: RawHand[]; face?: Head | null; body?: Dot[] | null; man?: { data: Uint8Array; w: number; h: number } }
export type Picture = HTMLVideoElement | ImageBitmap;

export function makeEyes(engine: string) {
  const files = { wasmLoaderPath: `${engine}.js`, wasmBinaryPath: `${engine}.wasm` }, eyes: { hands?: GestureRecognizer; face?: FaceLandmarker; body?: PoseLandmarker; man?: ImageSegmenter } = {}; let closed = false;
  const plain = (d: { x: number; y: number; visibility?: number }): Dot => ({ x: d.x, y: d.y, visibility: d.visibility });
  return {
    async load(sense: Sense) {
      const v = await import("@mediapipe/tasks-vision"), base = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: MODELS[sense], delegate }, runningMode: "VIDEO" as const });
      const make = (d: "GPU" | "CPU"): Promise<GestureRecognizer | FaceLandmarker | PoseLandmarker | ImageSegmenter> =>
        sense === "hands" ? v.GestureRecognizer.createFromOptions(files, { ...base(d), numHands: 2 }) : sense === "face" ? v.FaceLandmarker.createFromOptions(files, { ...base(d), numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true })
        : sense === "body" ? v.PoseLandmarker.createFromOptions(files, { ...base(d), numPoses: 1 }) : v.ImageSegmenter.createFromOptions(files, { ...base(d), outputConfidenceMasks: true, outputCategoryMask: false });
      const eye = await make("GPU").catch(() => make("CPU")); if (closed) eye.close(); else Object.assign(eyes, { [sense]: eye });
    },
    look(sense: Sense, picture: Picture, at: number): Found {
      if (sense === "hands") { const r = eyes.hands!.recognizeForVideo(picture, at); return { hands: r.landmarks.map((dots, i) => { const side = r.handedness[i]?.[0], g = r.gestures[i]?.[0]; return { dots: dots.map((d) => ({ x: d.x, y: d.y, z: d.z })), side: side?.categoryName === "Left" ? "left" : "right", sure: side?.score ?? 0.5, gesture: (g?.score ?? 0) > 0.55 ? g!.categoryName : "None" }; }) }; }
      if (sense === "body") return { body: eyes.body!.detectForVideo(picture, at).landmarks[0]?.map(plain) ?? null };
      if (sense === "face") {
        const r = eyes.face!.detectForVideo(picture, at), d = r.faceLandmarks[0], shapes = r.faceBlendshapes[0]?.categories ?? [], m = r.facialTransformationMatrixes[0]; if (!d || !m) return { face: null };
        const g = gazeOf(m.data, shapes), of = (n: string) => shapes.find((s) => s.categoryName === n)?.score ?? 0;
        return { face: { x: d[1]!.x, y: d[1]!.y, yaw: g.yaw, pitch: g.pitch, smile: (of("mouthSmileLeft") + of("mouthSmileRight")) / 2, top: plain(d[10]!), left: plain(d[234]!), right: plain(d[454]!) } };
      }
      let man: Found["man"]; eyes.man!.segmentForVideo(picture, at, (r) => { const m = r.confidenceMasks?.at(-1); if (m) man = { data: m.getAsUint8Array().slice(), w: m.width, h: m.height }; }); return { man };
    },
    close() { closed = true; for (const e of Object.values(eyes)) e?.close(); },
  };
}
