import type { ClassCard } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { ClassTile, JoinClass } from "@/components/classes";
import { Button, Empty, Page, Ready } from "@/components/ui";
import { useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { openWeb } from "@/lib/go";

export default function Classes() {
  const view = useView<ClassCard[]>("classes", 60_000), staff = !learns(useMe().role), [join, setJoin] = useState(false);
  return (
    <Page top view={view} title="Classes" end={staff ? null : <Button small onPress={() => setJoin(true)}>Join a class</Button>}>
      <Ready view={view}>{(list) => list.length ? <View style={{ gap: 14 }}>{list.map((k) => <ClassTile key={k.id} c={k} staff={staff} />)}</View> : staff ? <Empty title="No classes yet" action={<Button onPress={() => void openWeb("/classes")}>Open the website</Button>}>Create your first class on the website, then run it from here.</Empty> : <Empty title="Join your first class" action={<Button onPress={() => setJoin(true)}>Enter class code</Button>}>Ask your teacher for the code.</Empty>}</Ready>
      <JoinClass open={join} onClose={() => setJoin(false)} onDone={() => void view.load()} />
    </Page>
  );
}
