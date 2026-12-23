import type { Around, Role } from "@api";
import { router } from "expo-router";
import { Award, BookOpen, Briefcase, ChartUp, ClipboardList, HelpCircle, Send, Bell, CalendarClock, Check, Flag, Globe, Lock, LogOut, MessageCircle, Moon, Smartphone, Sun, Trash2, Trophy, UserRound, UsersRound, type Icon } from "@/components/icons";
import { useState } from "react";
import { Linking, Platform, Switch, View } from "react-native";
import { LearnGrid } from "@/components/learn";
import { Avatar, Card, confirm, List, Muted, Page, Press, Row, Section, T, ui, Wordmark } from "@/components/ui";
import { useAuth, learns, useMe } from "@/lib/auth";
import { act, useView, VERSION } from "@/lib/api";
import { plural } from "@/lib/format";
import { openWeb } from "@/lib/go";
import { useNewest } from "@/lib/newest";
import { turnOn, useReminders } from "@/lib/reminders";
import { setLook, useColors, useLook, type Look } from "@/lib/theme";

const LOOKS: [Look, string, Icon][] = [["light", "Light", Sun], ["dark", "Dark", Moon], ["phone", "Same as phone", Smartphone]];

/** The desk work of each job. These open on the website, inside the app. */
const TRACK = ["/students", "Student progress", "Who practises, and who went quiet", ChartUp] as const, SHARE = ["/share", "Share with students", "Send notes, questions or a link", Send] as const, ATTEND = ["/attendance", "Attendance", "Every class and teacher", Check] as const, PEOPLE = ["/admin/people", "People", "Let teachers in and manage accounts", UsersRound] as const, ASKED = ["/admin/enquiries", "Enquiries", "People who asked about a course", MessageCircle] as const, BANK = ["/question-bank", "Question bank", "Your questions, ready for any exam", HelpCircle] as const;
const DESK: Partial<Record<Role, (readonly [href: string, title: string, sub: string, icon: Icon])[]>> = {
  teacher: [TRACK, BANK], management: [TRACK, ATTEND, SHARE, ["/notes", "Notes", "What students read, by subject", BookOpen], ["/interview-prep", "Interview prep", "Questions to ask or share", Briefcase], ["/news", "Tech news", "What is new this week", Globe], PEOPLE, ASKED],
  admin: [["/dashboard?view=teachers", "Management", "How each teacher is doing", Briefcase], TRACK, ATTEND, SHARE, PEOPLE, ["/admin/subjects", "Subjects", "Syllabuses for every class", BookOpen], ASKED, ["/admin/activity", "Activity log", "Who changed what", ClipboardList], BANK],
};

export default function More() {
  const me = useMe(), { signOut } = useAuth(), c = useColors(), look = useLook(), { state: remind, choose } = useReminders(), [asking, setAsking] = useState(false), staff = !learns(me.role), office = me.role === "management", { newest, get } = useNewest(), unread = useView<Around>("community/around", 0, 60_000).data?.unread;
  const lead = (Icon: Icon, bad?: boolean) => <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: bad ? c.dangerSoft : c.brandSoft, alignItems: "center", justifyContent: "center" }}><Icon size={20} color={bad ? c.danger : c.brandStrong} /></View>;
  const toggle = async () => {
    if (remind === "on") return choose("off");
    setAsking(true); const ok = await turnOn(); setAsking(false);
    if (!ok) confirm("Notifications are off", "Allow notifications for CodeCitadel in your phone's settings, then turn reminders on here.", "Open settings", () => void Linking.openSettings(), false);
  };
  const leave = async () => { try { const r = await act("askDeletion", {}); confirm(r.ok ? "We'll delete your account" : "That didn't work", r.ok ? "It will be gone within 30 days. You can sign out now." : r.message, r.ok ? "Sign out" : "OK", () => { if (r.ok) void signOut(); }, false); } catch (e) { confirm("That didn't work", (e as Error).message, "OK", () => {}, false); } };
  return (
    <Page top title="More">
      <Press label="Your community profile" onPress={() => router.push(`/community/people/${me.id}`)}><Card style={[ui.row, { gap: 16 }]}><Avatar name={me.name} photo={me.photo} size={60} /><View style={{ flex: 1 }}><T size="h2">{me.name}</T><Muted numberOfLines={1}>{me.email}</Muted>{!staff && Boolean(me.rollNumber) && <Muted size="small">Roll number {me.rollNumber}</Muted>}</View></Card></Press>
      {DESK[me.role ?? "student"] && <Section title={me.role === "teacher" ? "Teaching" : "Institute"}><List>{DESK[me.role!]!.map(([href, title, sub, Icon]) => <Row key={href} lead={lead(Icon)} title={title} sub={sub} onPress={() => void openWeb(href)} />)}</List></Section>}
      {!office && <Section title="Learn"><LearnGrid /></Section>}
      <Section title="You"><List>{[<Row key="m1" lead={lead(MessageCircle)} title="Messages" sub={unread ? `${plural(unread, "chat")} with something new` : staff ? "Write to students and colleagues" : "Write to teachers and classmates"} onPress={() => router.push("/messages" as never)} />, <Row key="t" lead={lead(CalendarClock)} title="Timetable" onPress={() => router.push("/timetable")} />, !staff && <Row key="r" lead={lead(Award)} title="Report card" sub="Everything you do, in one score" onPress={() => router.push("/results")} />, <Row key="l" lead={lead(Trophy)} title="Leaderboard" onPress={() => router.push("/leaderboard")} />, staff && !office && <Row key="m" lead={lead(Flag)} title="Reported posts" onPress={() => router.push("/community/reports")} />, <Row key="p" lead={lead(UsersRound)} title="Community profile" onPress={() => router.push(`/community/people/${me.id}`)} />, <Row key="d" lead={lead(UserRound)} title="Your details" onPress={() => router.push("/profile")} />]}</List></Section>
      {remind !== "loading" && Platform.OS !== "web" && <Section title="Notifications"><Press role="checkbox" selected={remind === "on"} disabled={asking} buzz label="Notifications" onPress={() => void toggle()}><Card style={[ui.row, { gap: 14 }]}>{lead(Bell)}<View style={{ flex: 1 }}><T weight="medium">{remind === "on" ? "Notifications are on" : "Notifications are off"}</T><Muted size="small">{staff ? "Before each class, messages and replies." : "Classes, exams, work, results, messages and replies."}</Muted></View><View pointerEvents="none"><Switch value={remind === "on"} trackColor={{ true: c.brand, false: c.line }} thumbColor="#fff" /></View></Card></Press></Section>}
      <Section title="Colours"><View accessibilityRole="radiogroup" style={[ui.row, { gap: 10, alignItems: "stretch" }]}>{LOOKS.map(([k, name, Icon]) => { const on = look === k; return <Press key={k} role="radio" selected={on} buzz label={name} onPress={() => setLook(k)} style={{ flex: 1, minHeight: 92, alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brandSoft : c.surface, padding: 8 }}><Icon size={25} filled={on} color={on ? c.brandStrong : c.muted} /><T size="small" center weight={on ? "semi" : "medium"} color={on ? c.brandStrong : c.ink} maxFontSizeMultiplier={1.2}>{name}</T>{on && <View style={{ position: "absolute", top: 6, right: 6 }}><Check size={18} filled color={c.brand} /></View>}</Press>; })}</View></Section>
      <List>{[newest && <Row key="n" lead={lead(Smartphone)} title="Update the app" sub={`Version ${newest.version} is ready`} onPress={() => void get()} />, <Row key="w" lead={lead(Globe)} title="Open the website" sub={office ? "Everything for the institute" : staff ? "Create exams, classes and syllabuses" : undefined} onPress={() => void openWeb("/dashboard")} />, <Row key="p" lead={lead(Lock)} title="Privacy" onPress={() => void openWeb("/privacy")} />, <Row key="t" lead={lead(Lock)} title="Terms and rules" onPress={() => void openWeb("/terms")} />, <Row key="s" lead={lead(LogOut, true)} title="Sign out" chevron={false} onPress={() => confirm("Sign out?", "Your classes and answers stay safe in your account.", "Sign out", () => void signOut())} />, me.role !== "admin" && <Row key="d" lead={lead(Trash2, true)} title="Delete account" chevron={false} onPress={() => confirm("Delete your account?", staff ? "Your posts and messages are deleted for good. You can change your mind until the office deletes the account." : "Your classes, answers, marks, posts and messages are deleted for good within 30 days. Until then you can change your mind in Settings on the website.", "Delete my account", () => void leave())} />]}</List>
      <View style={{ alignItems: "center", gap: 8 }}><Wordmark height={16} color={c.muted} dot={c.muted} /><Muted size="small">Version {VERSION || "preview"}</Muted></View>
    </Page>
  );
}
