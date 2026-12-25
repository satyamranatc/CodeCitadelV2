/** Pikaicons (pikaicons.com, MIT), under the names this app uses. */
import * as P from "@pikaicons/core-free";
import type { ReactNode } from "react";
import Svg, { G, Path } from "react-native-svg";

type Node = P.IconSvgElement[number];
export type Icon = (p: { size?: number; color?: string; filled?: boolean }) => ReactNode;
const draw = ([tag, attrs, children]: Node, key: number): ReactNode => tag === "g" ? <G key={key} {...attrs}>{children?.map(draw)}</G> : <Path key={key} {...attrs} />;
/** `filled` shows the solid version, for something switched on or the tab you are on. */
const icon = (line: P.IconSvgElement, solid = line): Icon => function PikaIcon({ size = 24, color = "#000", filled }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" color={color}>{(filled ? solid : line).map(draw)}</Svg>;
};

export const Award = icon(P.AwardMedalIcon, P.AwardMedalSolidIcon), Bell = icon(P.NotificationBellOnIcon, P.NotificationBellOnSolidIcon), BookOpen = icon(P.File02Icon, P.File02SolidIcon), Bookmark = icon(P.BookmarkIcon, P.BookmarkSolidIcon);
export const CalendarClock = icon(P.CalendarIcon, P.CalendarSolidIcon), Camera = icon(P.CameraIcon), ChartUp = icon(P.GraphTrendLineUpwardIcon), Check = icon(P.CheckTickCircleIcon, P.CheckTickCircleSolidIcon), ChevronDown = icon(P.ChevronDownIcon), ChevronRight = icon(P.ChevronRightIcon);
export const CirclePlay = icon(P.PlayCircleIcon, P.PlayCircleSolidIcon), ClipboardList = icon(P.ClipboardCheckIcon, P.ClipboardCheckSolidIcon), CloudOff = icon(P.CloudIcon), CodeXml = icon(P.CodeIcon), Ellipsis = icon(P.ThreeDotsMenuHorizontalIcon), FileText = icon(P.FileIcon, P.FileSolidIcon), Flag = icon(P.FlagIcon, P.FlagSolidIcon);
export const ArrowRight = icon(P.ArrowRightIcon), Clock = icon(P.ClockIcon, P.ClockSolidIcon), HelpCircle = icon(P.QuestionMarkCircleIcon, P.QuestionMarkCircleSolidIcon);
export const Briefcase = icon(P.BriefcaseJobIcon, P.BriefcaseJobSolidIcon), Dumbbell = icon(P.DumbbellIcon, P.DumbbellSolidIcon), Lock = icon(P.LockCloseIcon, P.LockCloseSolidIcon);
export const Globe = icon(P.GlobeIcon), GraduationCap = icon(P.BulbOnIcon, P.BulbOnSolidIcon), Heart = icon(P.HeartIcon, P.HeartSolidIcon), House = icon(P.HomeIcon, P.HomeSolidIcon), ImageIcon = icon(P.PhotoImageIcon), Layers = icon(P.LayerTwoIcon, P.LayerTwoSolidIcon);
export const LayoutGrid = icon(P.GridDashboard02Icon, P.GridDashboard02SolidIcon), Link2 = icon(P.LinkSlantIcon), LogOut = icon(P.LogOutRightIcon), Menu = icon(P.BurgerMenuThreeIcon), MessageCircle = icon(P.ChatIcon, P.ChatSolidIcon), Moon = icon(P.MoonIcon, P.MoonSolidIcon), PenLine = icon(P.PencilEditIcon, P.PencilEditSolidIcon);
export const Plus = icon(P.PlusIcon), Presentation = icon(P.LaptopIcon, P.LaptopSolidIcon), RefreshCw = icon(P.RefreshIcon), Smartphone = icon(P.PhoneIcon, P.PhoneSolidIcon), Send = icon(P.SendPlaneHorizontalIcon, P.SendPlaneHorizontalSolidIcon), Sun = icon(P.SunIcon, P.SunSolidIcon), Trash2 = icon(P.DeleteDustbin01Icon), Trophy = icon(P.TrophyIcon, P.TrophySolidIcon);
export const UserRound = icon(P.UserCircleIcon, P.UserCircleSolidIcon), UsersRound = icon(P.UserLoveHeartIcon, P.UserLoveHeartSolidIcon), X = icon(P.MultipleCrossCancelIcon);
/** The website's own raised hand. The set has none. */
export const Hand = icon([["path", { d: "M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8.5a6.5 6.5 0 0 1-6.5 6.5c-2.4 0-3.9-1-5.2-3.2l-2.1-3.6a1.5 1.5 0 0 1 2.5-1.6L8 15", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]);
export const ArrowLeft = icon(P.ArrowLeftIcon), Search = icon(P.SearchBigIcon, P.SearchBigSolidIcon), Video = icon(P.VideoCallIcon, P.VideoCallSolidIcon);
