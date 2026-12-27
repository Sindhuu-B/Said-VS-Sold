import type { Kind } from "./types.js";
/** Common promises a person can tap to add. None has a number, so nobody records an amount they were not told. */
export const CHIPS: Record<Kind, string[]> = {
  insurance: ["This is just like an FD.", "Returns are guaranteed.", "You can withdraw your money anytime.", "You only pay once.", "There are no charges.", "The maturity amount is tax free."],
  loan: ["Insurance is compulsory for this loan.", "There is no processing fee.", "You can close the loan anytime with no charges.", "You will get the full loan amount."],
};
