import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** The sign-in token lives in the iOS Keychain or Android Keystore. The browser version is only for previewing while developing. */
const web = Platform.OS === "web", KEY = "token", LOOK = "look";
export const readToken = async () => (web ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));
export const saveToken = async (t: string) => (web ? localStorage.setItem(KEY, t) : SecureStore.setItemAsync(KEY, t, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }));
export const clearToken = async () => (web ? localStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));

/** Read before the first screen is drawn, so the app never flashes the wrong colours. */
export const readLook = () => { try { return web ? localStorage.getItem(LOOK) : SecureStore.getItem(LOOK); } catch { return null; } };
export const saveLook = (v: string) => { try { if (web) localStorage.setItem(LOOK, v); else SecureStore.setItem(LOOK, v); } catch { /* The choice still holds until the app closes. */ } };
