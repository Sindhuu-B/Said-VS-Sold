import type { CaseInput } from "./types.js";
import { addDays, today } from "./deadlines.js";

/** All people, banks and insurers here are fictional. */
export interface Sample { id: string; name: string; note: string; daysAgo: number; data: Omit<CaseInput, "received"> }

export const SAMPLES: Sample[] = [
  {
    id: "fd-policy", name: "The “like an FD” policy", note: "Insurance sold as a deposit", daysAgo: 12,
    data: {
      kind: "insurance",
      pitch: `[02/12/26, 11:04 am] Ravi (Northlake Bank): Good morning ma'am. This plan is just like an FD, only better.
[02/12/26, 11:05 am] Ravi (Northlake Bank): You get guaranteed 9% returns every year.
[02/12/26, 11:06 am] Ravi (Northlake Bank): Pay for only 5 years. Rs. 1,00,000 per year.
[02/12/26, 11:09 am] Me: Can I take the money out if I need it?
[02/12/26, 11:10 am] Ravi (Northlake Bank): Yes ma'am, withdraw your money anytime.
[02/12/26, 11:12 am] Ravi (Northlake Bank): You also get life cover of 10 lakh and the maturity amount is fully tax free.`,
      papers: `BANYAN CREST LIFE - FUTURE BUILDER PLAN
Policy schedule and key features
1. Type of product: A participating life insurance plan. This is not a bank deposit.
2. Policy term: 20 years
3. Premium paying term: 12 years
4. Annual premium: Rs. 1,00,000
5. Sum assured on death: Rs. 10,00,000
6. Bonuses are not guaranteed and depend on the performance of the participating fund.
7. Surrender: No surrender value is payable if fewer than two full years of premiums are paid. After that, the surrender value may be less than the total premiums paid.
8. Tax: Tax benefits are subject to conditions and prevailing tax laws, which may change.
9. Free-look period: 30 days from the date of receipt of the policy document.`,
    },
  },
  {
    id: "loan-addon", name: "The loan with extra cover", note: "Insurance added to a loan", daysAgo: 9,
    data: {
      kind: "loan",
      pitch: `Notes from my call with Meera, Northlake Bank:
Meera: The interest rate is 10.5% per annum.
Meera: Insurance is compulsory, the loan will not be approved without it.
Meera: There is zero processing fee for you.
Meera: The full amount of 5 lakh will come to your account.
Meera: You can close the loan anytime with no charges.
Meera: Your EMI will be Rs. 10,747.`,
      papers: `NORTHLAKE BANK - PERSONAL LOAN AGREEMENT
1. Loan amount: Rs. 5,00,000
2. Rate of interest: 10.5% per annum, reducing balance
3. Tenure: 60 months
4. EMI: Rs. 10,747
5. Processing fee: Rs. 9,999 plus GST
6. Loan Shield insurance premium: Rs. 24,500
7. Wellness membership: Rs. 2,999
8. Net disbursed amount: Rs. 4,60,702
9. Insurance cover is optional and is not a condition for granting this loan.
10. Foreclosure charges: 4% of the outstanding principal. Foreclosure is allowed only after 12 EMIs.`,
    },
  },
  {
    id: "honest", name: "The honest sale", note: "Everything matches", daysAgo: 4,
    data: {
      kind: "insurance",
      pitch: `Agent: You pay premiums for 10 years.
Agent: The premium is Rs. 18,000 per year.
Agent: The life cover is Rs. 1 crore.`,
      papers: `BANYAN CREST LIFE - CLEAR TERM PLAN
1. Type of product: Pure term life insurance plan. No maturity benefit is payable.
2. Policy term: 30 years
3. Premium paying term: 10 years
4. Annual premium: Rs. 18,000
5. Sum assured on death: Rs. 1,00,00,000
6. Free-look period: 30 days from the date of receipt of the policy document.`,
    },
  },
];

export const sampleInput = (s: Sample): CaseInput => ({ ...s.data, received: addDays(today(), -s.daysAgo) });
