import mongoose from "mongoose";
const c=await mongoose.connect("mongodb://127.0.0.1:27018/codecitadel_dev"); const db=c.connection.db;
const ix={}; for (const n of (await db.listCollections().toArray()).map(x=>x.name)) if(!n.startsWith("system")) ix[n]=(await db.collection(n).indexes()).length; console.log(JSON.stringify(ix));
const U=async n=>String((await db.collection("users").findOne({name:n}))._id), ids={teacher:await U("Kavita Joshi"),student:await U("Aarav Sharma")};
const one=async(n,q={})=>String((await db.collection(n).findOne(q))?._id), batch=await one("batches",{students:new mongoose.Types.ObjectId(ids.student)}), exam=await one("exams"), course=await one("videocourses"), post=await one("communityposts");
const both=["/dashboard","/classes",`/classes/${batch}`,`/classes/${batch}/classwork`,`/classes/${batch}/people`,`/classes/${batch}/attendance`,`/classes/${batch}/labs`,`/classes/${batch}/live`,`/classes/${batch}/syllabus`,"/timetable","/leaderboard","/community","/community/activity","/community/groups",`/community/${post}`,`/community/people/${ids.student}`,"/messages","/learn",`/learn/${course}`,"/exams","/roadmap","/communication","/projects","/settings","/labs"], T=["/students",`/classes/${batch}/grades`,`/classes/${batch}/people/${ids.student}`,"/question-bank",`/exams/${exam}/results`,`/exams/${exam}/monitor`,"/community/reports"], St=["/results","/career","/data-lab","/design","/problems"];
const only=process.argv[2];
for (const [who,list] of [["student",[...both,...St]],["teacher",[...both,...T]]]) for (const p of list.filter(x=>!only||x.includes(only))) {
  const go=()=>fetch("http://localhost:3000"+p,{headers:{cookie:"cc_dev_user="+ids[who]},redirect:"manual"}).then(async r=>[r.status,(await r.arrayBuffer()).byteLength]);
  await go(); await new Promise(r=>setTimeout(r,150)); await db.command({profile:0}); await db.collection("system.profile").drop().catch(()=>{}); await db.command({profile:2});
  const t=Date.now(), [st,size]=await go(), ms=Date.now()-t; await db.command({profile:0});
  const q=(await db.collection("system.profile").find({ns:{$not:/system/}}).toArray()).filter(x=>x.op!=="command"||x.command.aggregate||x.command.count||x.command.distinct);
  const bad=q.filter(x=>/COLLSCAN/.test(x.planSummary??"")).map(x=>x.ns.split(".")[1]+JSON.stringify(x.command?.filter??x.command?.pipeline?.[0]??x.command?.query??x.command?.q??{}).slice(0,170));
  const writes=q.filter(x=>["update","insert","remove"].includes(x.op)).map(x=>x.ns.split(".")[1]);
  console.log(`${who} ${p.replace(/[0-9a-f]{24}/g,"ID")} ${st} q=${q.length} ${Math.round(size/1024)}KB ${ms}ms${writes.length?" writes:"+writes:""}${bad.length?"\n   SCAN "+[...new Set(bad)].join("\n   SCAN "):""}`);
}
await c.disconnect();
