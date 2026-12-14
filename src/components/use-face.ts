"use client";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { useCallback, useEffect, useRef, useState } from "react";
import { average, gazeOf, lookingAway, type Gaze } from "@/lib/gaze";

export type Face = "ok" | "away" | "none" | "many";
const ENGINE = "/vision/1.4.0/vision_wasm_internal", MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
/** Four looks a second is enough to notice, and light enough for a cheap phone. */
const LOOK_MS = 250, SETTLE = 12;
/** One odd reading is a twitch or a bad frame. Two in a row are real. */
const SURE = 2;

/** Looks for a face and where its eyes point, entirely on this device. `told` gets each look. Nothing is recorded or sent. */
export function useFace(stream: MediaStream | null, told: (f: Face) => void) {
  const [state, setState] = useState<"off" | "loading" | "on" | "failed">("off"), call = useRef(told), from = useRef<{ first: Gaze[]; usual: Gaze | null }>({ first: [], usual: null });
  /** Learns again how they face the screen, for the moment the interview begins. */
  const center = useCallback(() => { from.current = { first: [], usual: null }; }, []);
  useEffect(() => { call.current = told; });
  useEffect(() => {
    if (!stream) return;
    let gone = false, finder: FaceLandmarker | undefined, timer: ReturnType<typeof setInterval> | undefined;
    const video = document.createElement("video"); video.muted = true; video.playsInline = true; video.srcObject = stream;
    void (async () => {
      setState("loading");
      try {
        const { FaceLandmarker } = await import("@mediapipe/tasks-vision"), files = { wasmLoaderPath: `${ENGINE}.js`, wasmBinaryPath: `${ENGINE}.wasm` };
        const make = (delegate: "GPU" | "CPU") => FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numFaces: 2, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
        finder = await make("GPU").catch(() => make("CPU"));
        await video.play();
        if (gone) return finder.close();
        setState("on");
        let at = -1, last: Face = "ok", times = 0; center();
        const tell = (f: Face) => { times = f === last ? times + 1 : 1; last = f; if (f === "ok" || times >= SURE) call.current(f); };
        timer = setInterval(() => {
          if (document.hidden || video.readyState < 2 || video.currentTime === at) return;
          at = video.currentTime;
          const r = finder!.detectForVideo(video, performance.now()), n = r.faceLandmarks.length;
          if (n !== 1) return tell(n ? "many" : "none");
          const g = gazeOf(r.facialTransformationMatrixes[0]!.data, r.faceBlendshapes[0]!.categories);
          if (g.blink > 0.6) return; // a blink says nothing
          const c = from.current;
          if (!c.usual) { c.first.push(g); if (c.first.length >= SETTLE) c.usual = average(c.first); return tell("ok"); }
          tell(lookingAway(g, c.usual) ? "away" : "ok");
        }, LOOK_MS);
      } catch (e) { console.warn("[face]", e); if (!gone) setState("failed"); }
    })();
    return () => { gone = true; clearInterval(timer); if (timer) finder?.close(); video.srcObject = null; setState("off"); };
  }, [stream, center]);
  return { face: state, center };
}
