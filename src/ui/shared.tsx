import { Check, CircleDashed, Scale, TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Status } from "../lib/types";

export const PREVIEW = import.meta.env.MODE === "preview";
export type View = "home" | "check" | "result" | "cases" | "how";
export const LABEL: Record<Status, string> = { different: "Different", missing: "Not in the papers", check: "Depends", matches: "Matches" };
export const ICON = { different: TriangleAlert, missing: CircleDashed, check: Scale, matches: Check };

export function Tag({ status }: { status: Status }) {
  const I = ICON[status];
  return <span className={`tag ${status}`}><I size={15} aria-hidden />{LABEL[status]}</span>;
}
export function Copy({ text, children, main }: { text: string; children: ReactNode; main?: boolean }) {
  const [s, setS] = useState("");
  const go = async () => { try { await navigator.clipboard.writeText(text); setS("Copied"); } catch { setS("Select the text and copy it"); } setTimeout(() => setS(""), 2500); };
  return <button className={main ? "main" : ""} onClick={go} aria-live="polite">{s || children}</button>;
}
export function Save({ text, name, type = "text/plain", children = "Download" }: { text: string; name: string; type?: string; children?: ReactNode }) {
  if (PREVIEW) return null;
  return <button onClick={() => { const u = URL.createObjectURL(new Blob([text], { type })); Object.assign(document.createElement("a"), { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }}>{children}</button>;
}
