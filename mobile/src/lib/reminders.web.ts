/** The browser version is only for previewing while developing. It has no reminders, but shows how they look with EXPO_PUBLIC_ASK=1. */
export type Choice = "on" | "off" | "ask";
export const useReminders = (): { state: Choice | "loading"; choose: (v: "on" | "off") => Promise<void> } => ({ state: process.env.EXPO_PUBLIC_ASK ? "ask" : "off", choose: async () => {} });
export const turnOn = async () => false;
export const forgetReminders = async () => {};
export const ReminderLink = () => null;
export const onPush = (_f: () => void) => () => {};
