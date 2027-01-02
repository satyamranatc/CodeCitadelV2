/** Pikaicons (pikaicons.com, MIT), under the names this project uses. Only the icons listed here end up in the bundle. */
import * as P from "@pikaicons/core-free";
import { createElement, type ComponentProps, type ReactNode } from "react";

type Node = P.IconSvgElement[number];
export type Icon = (p: Omit<ComponentProps<"svg">, "children"> & { filled?: boolean }) => ReactNode;
const draw = ([tag, attrs, children]: Node, key: number): ReactNode => createElement(tag, { ...attrs, key }, children?.map(draw));
/** `filled` shows the solid version, for something switched on or the page you are on. */
const icon = (line: P.IconSvgElement, solid = line): Icon => function PikaIcon({ filled, ...p }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden={p["aria-label"] ? undefined : true} {...p}>{(filled ? solid : line).map(draw)}</svg>;
};

export const Award = icon(P.AwardMedalIcon, P.AwardMedalSolidIcon), BarChart3 = icon(P.GraphBarLineIcon), Bell = icon(P.NotificationBellOnIcon, P.NotificationBellOnSolidIcon);
export const BookOpen = icon(P.File02Icon, P.File02SolidIcon), Bookmark = icon(P.BookmarkIcon, P.BookmarkSolidIcon), CalendarClock = icon(P.CalendarIcon, P.CalendarSolidIcon), Check = icon(P.CheckTickCircleIcon, P.CheckTickCircleSolidIcon);
export const ArrowDown = icon(P.ArrowDownIcon), ChevronLeft = icon(P.ChevronLeftIcon), ChevronRight = icon(P.ChevronRightIcon), ArrowLeft = icon(P.ArrowLeftIcon), ArrowRight = icon(P.ArrowRightIcon), ClipboardList = icon(P.ClipboardCheckIcon, P.ClipboardCheckSolidIcon), Clock = icon(P.ClockIcon, P.ClockSolidIcon);
export const CloudOff = icon(P.CloudIcon, P.CloudSolidIcon), Code2 = icon(P.CodeIcon), Copy = icon(P.CopyIcon), Copied = icon(P.CopyCopiedIcon), Crown = icon(P.CrownWinnerKingIcon, P.CrownWinnerKingSolidIcon), ExternalLink = icon(P.ExternalLinkSquareIcon), Flag = icon(P.FlagIcon, P.FlagSolidIcon);
export const Heart = icon(P.HeartIcon, P.HeartSolidIcon), HelpCircle = icon(P.QuestionMarkCircleIcon, P.QuestionMarkCircleSolidIcon), Home = icon(P.HomeIcon, P.HomeSolidIcon), ImagePlus = icon(P.PhotoImagePlusIcon), Layers = icon(P.LayerTwoIcon, P.LayerTwoSolidIcon);
/** Pikaicons has no megaphone, so this one is drawn in the same line. */
export const Megaphone = icon([["path", { d: "M5 9.500h3.500L17 5v14l-8.500-4.500H5a1.500 1.500 0 0 1-1.500-1.500v-2A1.500 1.500 0 0 1 5 9.500ZM8 14.500V18a1.750 1.750 0 0 0 3.500 0v-2M20.500 10.500v3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), Mail = icon(P.EnvelopeIcon, P.EnvelopeSolidIcon), Eye = icon(P.EyeOnIcon, P.EyeOnSolidIcon);
export const Search = icon(P.SearchIcon), Link2 = icon(P.LinkSlantIcon), LogOut = icon(P.LogOutRightIcon), Maximize = icon([["path", { d: "M9 4H6a2 2 0 0 0-2 2v3M15 4h3a2 2 0 0 1 2 2v3M9 20H6a2 2 0 0 1-2-2v-3M15 20h3a2 2 0 0 0 2-2v-3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), Minimize = icon([["path", { d: "M4 9h3a2 2 0 0 0 2-2V4M20 9h-3a2 2 0 0 1-2-2V4M4 15h3a2 2 0 0 1 2 2v3M20 15h-3a2 2 0 0 0-2 2v3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), Menu = icon(P.BurgerMenuThreeIcon), MessageCircle = icon(P.ChatIcon, P.ChatSolidIcon), MessageSquare = icon(P.PhoneIcon, P.PhoneSolidIcon);
export const Moon = icon(P.MoonIcon, P.MoonSolidIcon), Sun = icon(P.SunIcon, P.SunSolidIcon), MoreHorizontal = icon(P.ThreeDotsMenuHorizontalIcon), Plus = icon(P.PlusIcon), Printer = icon(P.PrinterIcon), RefreshCw = icon(P.RefreshIcon);
export const Settings = icon(P.Settings01Icon, P.Settings01SolidIcon), ShieldCheck = icon(P.ShieldCheckIcon, P.ShieldCheckSolidIcon), Sparkle = icon(P.SparkleAi01Icon, P.SparkleAi01SolidIcon), Trash2 = icon(P.DeleteDustbin01Icon), TrendUp = icon(P.GraphTrendLineUpwardIcon);
export const Trophy = icon(P.TrophyIcon, P.TrophySolidIcon), Users = icon(P.UserIcon, P.UserSolidIcon), UsersRound = icon(P.UserLoveHeartIcon, P.UserLoveHeartSolidIcon), X = icon(P.MultipleCrossCancelIcon), Grid = icon(P.GridDashboard02Icon), Send = icon(P.SendPlaneHorizontalIcon), Play = icon(P.PlayCircleIcon, P.PlayCircleSolidIcon);
export const Briefcase = icon(P.BriefcaseJobIcon, P.BriefcaseJobSolidIcon), Mic = icon(P.MicOnIcon, P.MicOnSolidIcon), Video = icon(P.VideoCallIcon, P.VideoCallSolidIcon), Volume = icon(P.VolumeTwoIcon, P.VolumeTwoSolidIcon), Upload = icon(P.UploadUpIcon);
export const Download = icon(P.DownloadBarDownIcon), Pencil = icon(P.PencilEditIcon);
export const Brush = icon(P.PaintBrushIcon, P.PaintBrushSolidIcon), Bulb = icon(P.BulbOnIcon, P.BulbOnSolidIcon);
export const Dumbbell = icon(P.DumbbellIcon, P.DumbbellSolidIcon), Lock = icon(P.LockCloseIcon, P.LockCloseSolidIcon), Flame = icon(P.FireIcon, P.FireSolidIcon);
export const Repeat = icon([["path", { d: "M17 3l3.5 3.5L17 10M20 6.5H8a4 4 0 0 0-4 4V12M7 21l-3.5-3.5L7 14M4 17.5h12a4 4 0 0 0 4-4V12", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]);
export const Database = icon(P.DatabaseIcon), Share = icon(P.Share01Icon, P.Share01SolidIcon);

/* Drawn here in the same line, because the free set has none of these. */
const line = (...d: string[]) => icon(d.map((x) => ["path", { d: x, stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]) as unknown as P.IconSvgElement);
export const At = line("M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z", "M16 8v5.2a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.6 7.2");
export const Key = line("M20.5 8.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z", "M11.6 11.6 3.5 19.700M6.500 16.700l2.600 2.600", "M15.500 8.500h.01");
export const Smile = line("M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z", "M8.5 14.5a4.5 4.5 0 0 0 7 0", "M9 9.5h.01M15 9.5h.01");
export const Hand = line("M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8.5a6.5 6.5 0 0 1-6.5 6.5c-2.4 0-3.9-1-5.2-3.2l-2.1-3.6a1.5 1.5 0 0 1 2.5-1.6L8 15");
export const MicOff = line("M9 5a3 3 0 0 1 6 0v5M9 9v2a3 3 0 0 0 4.5 2.6M5 11a7 7 0 0 0 11.2 5.6M19 11c0 .8-.1 1.5-.4 2.2M12 18v3M4 3l16 18");
export const VideoOff = line("M15.5 11V8a2 2 0 0 0-2-2H9.5M5 6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8.5a2 2 0 0 0 1.8-1.1M16 11l5-3v8l-2-1.2M3 3l18 18");
export const VolumeOff = line("M11 5 6.5 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.5L11 19V5Z", "M16 9.5l5 5M21 9.5l-5 5");
export const PopOut = line("M20.5 10V6.5a2 2 0 0 0-2-2h-13a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2H9", "M13 14.5a1.5 1.5 0 0 1 1.5-1.5h5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 13 18v-3.5Z");
export const ScreenShare = line("M4 4h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 16H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4ZM8 20h8", "M12 12.5V7.5M9.8 9.5 12 7.3l2.2 2.2");
export const Pause = line("M9 6v12M15 6v12");
export const Film = line("M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4Z", "M8 4v16M16 4v16M8 12h8M3.5 8.5H8M3.5 15.5H8M16 8.5h4.5M16 15.5h4.5"), Book = line("M12 6.5C10.3 5.2 7.8 4.6 4.5 4.6A1 1 0 0 0 3.5 5.6v11.6a1 1 0 0 0 1 1c3.3 0 5.8.6 7.5 1.9 1.7-1.3 4.2-1.9 7.5-1.9a1 1 0 0 0 1-1V5.6a1 1 0 0 0-1-1c-3.3 0-5.8.6-7.5 1.9Z", "M12 6.5v13.6");
export const Globe = icon(P.GlobeIcon, P.GlobeSolidIcon);
export const Bullets = line("M9 6h11M9 12h11M9 18h11", "M4.5 6h.01M4.5 12h.01M4.5 18h.01"), Numbers = line("M10 6h10M10 12h10M10 18h10", "M4 4.5 5.5 4v4M4 14.2c0-1.6 2.4-1.6 2.4 0 0 1.2-2.4 1.6-2.4 3h2.6");
export const Marker = line("m9 15 8.5-8.5a2.1 2.1 0 0 0-3-3L6 12v3h3Z", "M4 20h16"), QuoteMark = line("M9.5 7C6.5 8 5 10 5 13.5V17h4.5v-4.5H7M18.5 7c-3 1-4.5 3-4.5 6.5V17h4.5v-4.5H16");
export const ZoomIn = icon([["path", { d: "M20 20l-4.2-4.2M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM10.5 7.5v6M7.5 10.5h6", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), ZoomOut = icon([["path", { d: "M20 20l-4.2-4.2M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM7.5 10.5h6", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]);
export const Stretch = icon([["path", { d: "M3 5v14M21 5v14M7 12h10M9.5 9 6.5 12l3 3M14.5 9l3 3-3 3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]);
export const Tree = line("M12 8v4M12 12H6v3.5M12 12h6v3.5", "M12 3.5a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5ZM6 15.5A2.25 2.25 0 1 1 6 20a2.25 2.25 0 0 1 0-4.5ZM18 15.5a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5Z");
export const Camera = line("M4 7.5h3l1.6-2.3a1 1 0 0 1 .8-.4h5.2a1 1 0 0 1 .8.4L17 7.500h3A1.500 1.500 0 0 1 21.500 9v9a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500Z", "M12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z");
export const Keyboard = line("M4 6h16a1.500 1.500 0 0 1 1.500 1.500v9A1.500 1.500 0 0 1 20 18H4a1.500 1.500 0 0 1-1.500-1.500v-9A1.500 1.500 0 0 1 4 6Z", "M6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14h8");
/** Aethria's own shape: the crystal and its smile. */
export const Crystal = line("M12 3.800c1 0 1.800.6 2.200 1.500l4.900 11c.8 1.800-.500 3.700-2.400 3.700H7.300c-1.900 0-3.200-1.900-2.400-3.700l4.900-11c.4-.9 1.200-1.500 2.200-1.500Z", "M10 12.500h.01M14 12.500h.01", "M10.200 15.500a2.600 2.600 0 0 0 3.600 0");
