import type { AddOn, Finding, Kind } from "./types.js";
import { nice } from "./deadlines.js";
import { rupees } from "./text.js";

export type LetterType = "cancel" | "complain" | "ask";
export interface LetterFields { name: string; ref: string; seller: string }

export function letter(type: LetterType, kind: Kind, f: LetterFields, received: string, findings: Finding[], addOns: AddOn[]): string {
  const name = f.name.trim() || "[Your name]";
  const ref = f.ref.trim() || (kind === "insurance" ? "[Policy number]" : "[Loan account number]");
  const to = f.seller.trim() || (kind === "insurance" && type === "cancel" ? "[Insurance company]" : "[Bank or company name]");
  const label = kind === "insurance" ? "policy" : "loan";
  const subject = type === "cancel" ? `Request to cancel policy ${ref} within the free-look period`
    : type === "complain" ? `Complaint about how my ${label} ${ref} was sold`
    : `Please confirm these points in writing: ${label} ${ref}`;

  const points = findings.map((x, i) => {
    const doc = x.sold ? `The papers say (${x.sold.where}): "${x.sold.text}"` : "I cannot find this in the papers.";
    return `${i + 1}. ${x.title}\n   I was told: "${x.said.text}"\n   ${doc}`;
  }).join("\n\n");

  const opening = type === "cancel"
    ? `I received the policy document on ${nice(received)}. I am writing within 30 days of that date to cancel the policy under the free-look provision.`
    : type === "complain"
    ? `I received the papers for this ${label} on ${nice(received)}. What I was told when I bought it does not match what the papers say.`
    : `I received the papers for this ${label} on ${nice(received)}. Before I decide what to do, please confirm the points below in writing.`;

  const asks = type === "cancel"
    ? ["Cancel the policy and refund the premium, less only the deductions the rules allow.", "Send me a breakdown of any deduction.", "Confirm in writing that you received this request, with the date."]
    : type === "complain"
    ? ["Look into how this product was sold to me.", ...(addOns.length ? [`Cancel and refund the add-ons I did not freely choose: ${addOns.map((a) => `${a.name} (${rupees(a.amount)})`).join(", ")}.`] : []), "Refund what I paid if you find it was mis-sold.", "Give me a complaint number and a written reply."]
    : findings.map((x) => x.ask);

  return [
    `To: ${to}`, `Subject: ${subject}`, "", "Dear Sir or Madam,", "", opening,
    ...(points ? ["", type === "cancel" ? "These are the differences I found:" : "The points are:", "", points] : []),
    "", "Please:", ...(asks.length ? asks : ["Send me a complete signed copy of all documents."]).map((a) => `- ${a}`),
    "", "I have kept copies of the messages and documents quoted here.", "", "Regards,", name,
  ].join("\n");
}
