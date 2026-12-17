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
export const Link2 = icon(P.LinkSlantIcon), LogOut = icon(P.LogOutRightIcon), Maximize = icon([["path", { d: "M9 4H6a2 2 0 0 0-2 2v3M15 4h3a2 2 0 0 1 2 2v3M9 20H6a2 2 0 0 1-2-2v-3M15 20h3a2 2 0 0 0 2-2v-3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), Minimize = icon([["path", { d: "M4 9h3a2 2 0 0 0 2-2V4M20 9h-3a2 2 0 0 1-2-2V4M4 15h3a2 2 0 0 1 2 2v3M20 15h-3a2 2 0 0 0-2 2v3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }]]), Menu = icon(P.BurgerMenuThreeIcon), MessageCircle = icon(P.ChatIcon, P.ChatSolidIcon), MessageSquare = icon(P.PhoneIcon, P.PhoneSolidIcon);
export const Moon = icon(P.MoonIcon, P.MoonSolidIcon), Sun = icon(P.SunIcon, P.SunSolidIcon), MoreHorizontal = icon(P.ThreeDotsMenuHorizontalIcon), Plus = icon(P.PlusIcon), Printer = icon(P.PrinterIcon), RefreshCw = icon(P.RefreshIcon);
export const Settings = icon(P.Settings01Icon, P.Settings01SolidIcon), ShieldCheck = icon(P.ShieldCheckIcon, P.ShieldCheckSolidIcon), Sparkle = icon(P.SparkleAi01Icon, P.SparkleAi01SolidIcon), Trash2 = icon(P.DeleteDustbin01Icon), TrendUp = icon(P.GraphTrendLineUpwardIcon);
export const Trophy = icon(P.TrophyIcon, P.TrophySolidIcon), Users = icon(P.UserIcon, P.UserSolidIcon), UsersRound = icon(P.UserLoveHeartIcon, P.UserLoveHeartSolidIcon), X = icon(P.MultipleCrossCancelIcon), Grid = icon(P.GridDashboard02Icon), Send = icon(P.SendPlaneHorizontalIcon), Play = icon(P.PlayCircleIcon, P.PlayCircleSolidIcon);
export const Briefcase = icon(P.BriefcaseJobIcon, P.BriefcaseJobSolidIcon), Mic = icon(P.MicOnIcon, P.MicOnSolidIcon), Video = icon(P.VideoCallIcon, P.VideoCallSolidIcon), Volume = icon(P.VolumeTwoIcon, P.VolumeTwoSolidIcon), Upload = icon(P.UploadUpIcon);
export const Brush = icon(P.PaintBrushIcon, P.PaintBrushSolidIcon), Bulb = icon(P.BulbOnIcon, P.BulbOnSolidIcon);
export const Dumbbell = icon(P.DumbbellIcon, P.DumbbellSolidIcon), Lock = icon(P.LockCloseIcon, P.LockCloseSolidIcon), Flame = icon(P.FireIcon, P.FireSolidIcon);
export const Database = icon(P.DatabaseIcon), Share = icon(P.Share01Icon, P.Share01SolidIcon);
