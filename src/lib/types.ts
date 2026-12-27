export type Kind = "insurance" | "loan";
export type Status = "different" | "missing" | "check" | "matches";

export interface Line { text: string; n: number; page?: number }
export interface Quote { text: string; where: string }

export interface Finding {
  id: string;
  title: string;
  status: Status;
  said: Quote;
  sold: Quote | null;
  why: string;
  ask: string;
  by: "rules" | "ai";
}

export interface AddOn { name: string; amount: number; quote: Quote; mentioned: boolean }
export interface Untold { title: string; quote: Quote; why: string }

export interface CaseInput {
  kind: Kind;
  /** What the seller said: chat, email, brochure text or the buyer's own notes. */
  pitch: string;
  /** What was signed or received: policy, loan agreement, sanction letter. */
  papers: string;
  /** yyyy-mm-dd, the day the buyer received the papers. */
  received: string;
}

export interface Report { findings: Finding[]; addOns: AddOn[]; untold: Untold[] }
