import type { ReactNode } from "react";
import { Head, Svg, Txt } from "./art-kit";
import { cx } from "./ui";

/** Drawings for the PySpark notes. The same café orders walk through all of them. */
const KIND = { C: ["Chai", "fill-brand-soft", "fill-brand-strong"], S: ["Samosa", "fill-gold-soft", "fill-gold"], P: ["Poha", "fill-[#dcf5ea] dark:fill-[#0a2c20]", "fill-[#0b7050] dark:fill-[#6ee7b7]"] } as const;
type Kind = keyof typeof KIND;
const Pill = ({ x, y, k, w = 72 }: { x: number; y: number; k: Kind; w?: number }) => <g><rect x={x} y={y} width={w} height={20} rx={7} className={KIND[k][1]} /><Txt x={x + w / 2} y={y + 14} middle size={11} className={KIND[k][2]}>{KIND[k][0]}</Txt></g>;
const Machine = ({ x, y, w, h, name, children }: { x: number; y: number; w: number; h: number; name: string; children?: ReactNode }) => <g><rect x={x} y={y} width={w} height={h} rx={12} className="fill-surface stroke-line-strong" strokeWidth={1.2} /><Txt x={x + w / 2} y={y + 19} middle bold size={11.5}>{name}</Txt>{children}</g>;

/** Who does what: one driver, a manager who finds machines, and the executors with their slices. */
const Cluster = () => <Svg h={266} label="Your program runs on the driver. The driver asks the cluster manager for machines and sends tasks to three executors. Each executor works on two partitions of the data."><Head />
  <rect x={12} y={8} width={150} height={58} rx={12} className="fill-brand" /><Txt x={87} y={33} middle bold size={14} className="fill-on-brand">Driver</Txt><Txt x={87} y={51} middle size={11} className="fill-on-brand">your program, the plan</Txt>
  <rect x={222} y={8} width={126} height={58} rx={12} className="fill-gold-soft" /><Txt x={285} y={33} middle bold size={12.5} className="fill-gold">Cluster manager</Txt><Txt x={285} y={51} middle size={11} className="fill-gold">finds machines</Txt>
  <path d="M164 37H217" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />
  {[64, 180, 296].map((x) => <path key={x} d={`M87 68V92H${x}V112`} fill="none" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />)}
  <Txt x={96} y={86} size={11} className="fill-muted">tasks</Txt>
  {[8, 124, 240].map((x, i) => <Machine key={x} x={x} y={116} w={112} h={112} name={`Executor ${i + 1}`}>{[0, 1].map((j) => <g key={j}><rect x={x + 10} y={146 + j * 38} width={92} height={30} rx={8} className="fill-brand-soft" /><Txt x={x + 56} y={165 + j * 38} middle size={11.5} className="fill-brand-strong">{`Partition ${i * 2 + j + 1}`}</Txt></g>)}</Machine>)}
  <Txt x={180} y={254} middle size={11.5} className="fill-muted">One task works on one partition</Txt>
</Svg>;

/** The same dish has to meet in one place before it can be counted. */
function Shuffle() {
  const from: Kind[][] = [["C", "S", "C"], ["S", "P", "C"], ["P", "C", "S"]], to: Kind[] = ["C", "S", "P"], top = (i: number) => 26 + i * 100, count = { C: 4, S: 3, P: 2 };
  return <Svg h={332} label="Before: three partitions, each with chai, samosa and poha mixed. After the shuffle: all chai in one partition, all samosas in the second, all poha in the third.">
    <Txt x={52} y={14} middle bold size={12}>Before</Txt><Txt x={180} y={14} middle size={11.5} className="fill-muted">over the network</Txt><Txt x={306} y={14} middle bold size={12}>After</Txt>
    {from.flatMap((l, i) => l.map((k, j) => <path key={`${i}${j}`} d={`M92 ${top(i) + 37 + j * 23}C180 ${top(i) + 37 + j * 23} 176 ${top(to.indexOf(k)) + 50} 256 ${top(to.indexOf(k)) + 50}`} fill="none" className={cx(k === "C" ? "stroke-brand" : k === "S" ? "stroke-gold-mark" : "stroke-[#22a37a]")} strokeWidth={1.5} opacity={0.75} />))}
    {from.map((l, i) => <Machine key={i} x={4} y={top(i)} w={96} h={92} name={`Partition ${i + 1}`}>{l.map((k, j) => <Pill key={j} x={14} y={top(i) + 27 + j * 21} w={76} k={k} />)}</Machine>)}
    {to.map((k, i) => <Machine key={k} x={258} y={top(i) + 14} w={98} h={66} name={`Partition ${i + 1}`}><Pill x={268} y={top(i) + 41} w={78} k={k} /><Txt x={307} y={top(i) + 74} middle size={10.5} className="fill-muted">{`${count[k]} orders`}</Txt></Machine>)}
  </Svg>;
}

/** A small table is copied to everybody, and the big one stays where it is. */
const Broadcast = () => <Svg h={226} label="The small menu is copied to all three executors. The large orders table stays in its place, so no shuffle is needed."><Head />
  <rect x={105} y={8} width={150} height={44} rx={12} className="fill-gold-soft" /><Txt x={180} y={27} middle bold size={12.5} className="fill-gold">Menu, 7 rows</Txt><Txt x={180} y={43} middle size={10.5} className="fill-gold">small, so everyone gets a copy</Txt>
  {[64, 180, 296].map((x) => <path key={x} d={`M180 54V72H${x}V92`} fill="none" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />)}
  {[8, 124, 240].map((x, i) => <Machine key={x} x={x} y={96} w={112} h={98} name={`Executor ${i + 1}`}><rect x={x + 10} y={124} width={92} height={24} rx={7} className="fill-gold-soft" /><Txt x={x + 56} y={140} middle size={11} className="fill-gold">Menu</Txt><rect x={x + 10} y={154} width={92} height={30} rx={7} className="fill-brand-soft" /><Txt x={x + 56} y={173} middle size={11} className="fill-brand-strong">{`Orders, part ${i + 1}`}</Txt></Machine>)}
  <Txt x={180} y={217} middle size={11.5} className="fill-muted">The orders don’t move at all</Txt>
</Svg>;

export const SPARK_ART = { cluster: Cluster, shuffle: Shuffle, broadcast: Broadcast };
