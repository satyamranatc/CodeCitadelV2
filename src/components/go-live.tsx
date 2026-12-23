"use client";
import { startLive } from "@/server/actions/live";
import { ActionButton } from "./client";
import { Video } from "./icons";

/** Starts today's class from the cover of any of its pages. It asks once, because every student gets a notification. */
export const GoLive = ({ id }: { id: string }) => (
  <ActionButton className="min-h-11 shrink-0 rounded-full! border-0! bg-white! px-4! font-semibold text-[#1e293b]! hover:bg-white/90! sm:px-5!" action={() => startLive({ id })} goTo={`/live/${id}`} confirm={{ title: "Start the class now?", body: "Your students get a notification and can join at once.", cta: "Go live" }}><Video aria-hidden />Go live</ActionButton>
);
