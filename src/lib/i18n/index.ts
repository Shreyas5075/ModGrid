import en from "../../../messages/en.json";

export type Locale = "en" | "kn" | "hi";
export type Messages = typeof en;

export function getMessages(locale: Locale = "en"): Messages {
  // Kannada (kn) and Hindi (hi) stubs exist in messages/; fall back cleanly to en until translated
  void locale;
  return en;
}
