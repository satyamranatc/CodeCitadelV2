import type { CourseCard } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { CourseTile, GoOn, goOn } from "@/components/learn";
import { Button, Empty, Page, Ready, Segments } from "@/components/ui";
import { useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { openWeb } from "@/lib/go";

export default function Courses() {
  const view = useView<CourseCard[]>("courses"), [topic, setTopic] = useState(""), staff = !learns(useMe().role);
  return <Page view={view} title="Courses" lead="Watch a lesson, read its notes, tick it off." end={staff ? <Button small onPress={() => void openWeb("/learn")}>Make one</Button> : undefined}><Ready view={view}>{(list) => {
    const topics = [...new Set(list.map((k) => k.topic))], next = staff ? undefined : goOn(list), shown = list.filter((k) => !topics.includes(topic) || k.topic === topic);
    return list.length ? <>{next && <GoOn c={next} />}{topics.length > 1 && <Segments label="Topic" items={[["", "All"], ...topics.map((t) => [t, t] as const)]} value={topics.includes(topic) ? topic : ""} onChange={setTopic} />}<View style={{ gap: 16 }}>{shown.map((k) => <CourseTile key={k.id} c={k} />)}</View></> : <Empty title="No courses yet">{staff ? "Make the first one on the website, from your YouTube links." : "Your teachers are making the first one."}</Empty>;
  }}</Ready></Page>;
}
