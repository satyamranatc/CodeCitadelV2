import { BASE } from "@/lib/api";

export interface VideoProps { video: string; title: string; start?: number; /** Every few seconds, and when it stops. */ onTime?: (sec: number) => void; onDone?: () => void }
export interface Told { time: number; length: number; state: number | null }
export const address = (video: string, start: number) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?enablejsapi=1&rel=0&playsinline=1&iv_load_policy=3&origin=${encodeURIComponent(BASE)}${start > 5 ? `&start=${Math.floor(start)}` : ""}`;
/** The player tells us how far it is, by message. When a lesson counts as seen is the same rule as on the website. */
export function follow(p: { onTime?: (sec: number) => void; onDone?: () => void }) {
  let time = 0, length = 0, saved = 0, done = false;
  return (t: Told) => {
    if (t.length) length = t.length;
    time = t.time || time;
    if (done) return;
    if (length > 0 && (t.state === 0 || time >= length * 0.92)) { done = true; p.onDone?.(); return; }
    if (time > 3 && (Math.abs(time - saved) >= 20 || (t.state === 2 && time !== saved))) { saved = time; p.onTime?.(time); }
  };
}
/** Asks the player to report, and passes on what it says as {time, length, state}. Runs inside the page around the video. */
export const LISTEN = `(function(){var f=document.querySelector("iframe"),H="https://www.youtube-nocookie.com",heard=false,n=0,s=0;
var ask=setInterval(function(){if(heard||++n>60)clearInterval(ask);else f.contentWindow.postMessage(JSON.stringify({event:"listening",id:"lesson",channel:"widget"}),H)},500);
addEventListener("message",function(e){if(e.source!==f.contentWindow||e.origin!==H||typeof e.data!=="string")return;var d;try{d=JSON.parse(e.data)}catch(x){return}heard=true;var i=d.info;if(!i||typeof i!=="object"||(d.event!=="infoDelivery"&&d.event!=="initialDelivery"))return;var st=typeof i.playerState==="number"?i.playerState:null,now=Date.now();if(st===null&&now-s<1000)return;s=now;SEND({time:Number(i.currentTime)||0,length:Number(i.duration)||0,state:st})});
document.addEventListener("fullscreenchange",function(){SEND({full:Boolean(document.fullscreenElement)})})})()`;
