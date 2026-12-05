import { CreditBureauResult } from "@/types/loan";

const KNOWN_BUREAU_RECORDS: Record<string, Omit<CreditBureauResult, "fetched_at" | "endpoint">> = {
  ABCDE1234F: {
    id_number: "ABCDE1234F",
    credit_score: 792,
    credit_utilization_pct: 18,
    active_loans_count: 1,
    past_defaults: false,
    bureau_status: "ACTIVE_EXCELLENT",
  },
  PQRSX9012Z: {
    id_number: "PQRSX9012Z",
    credit_score: 548,
    credit_utilization_pct: 86,
    active_loans_count: 4,
    past_defaults: true,
    bureau_status: "HIGH_RISK_PAST_DELINQUENCY",
  },
  KLMNO5678P: {
    id_number: "KLMNO5678P",
    credit_score: 645,
    credit_utilization_pct: 52,
    active_loans_count: 2,
    past_defaults: false,
    bureau_status: "THIN_FILE_FAIR",
  },
  BCDEF2345G: {
    id_number: "BCDEF2345G",
    credit_score: 765,
    credit_utilization_pct: 22,
    active_loans_count: 1,
    past_defaults: false,
    bureau_status: "ACTIVE_GOOD",
  },
  CDEFG3456H: {
    id_number: "CDEFG3456H",
    credit_score: 698,
    credit_utilization_pct: 41,
    active_loans_count: 2,
    past_defaults: false,
    bureau_status: "ACTIVE_MODERATE",
  },
  DEFGH4567J: {
    id_number: "DEFGH4567J",
    credit_score: 562,
    credit_utilization_pct: 82,
    active_loans_count: 5,
    past_defaults: true,
    bureau_status: "HIGH_RISK_OVERLEVERAGED",
  },
  EFGHI5678K: {
    id_number: "EFGHI5678K",
    credit_score: 742,
    credit_utilization_pct: 27,
    active_loans_count: 1,
    past_defaults: false,
    bureau_status: "ACTIVE_GOOD",
  },
};

function deterministicHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function lookupCreditBureau(rawId: string): CreditBureauResult {
  const idNumber = (rawId || "UNKNOWN").trim().toUpperCase();
  const known = KNOWN_BUREAU_RECORDS[idNumber];
  const now = new Date().toISOString();
  const endpoint = `/api/credit-bureau?id=${encodeURIComponent(idNumber)}`;

  if (known) {
    return {
      ...known,
      fetched_at: now,
      endpoint,
    };
  }

  const h = deterministicHash(idNumber);
  const credit_score = 540 + (h % 280); // 540..819
  const credit_utilization_pct = 12 + ((h >> 3) % 75); // 12..86%
  const active_loans_count = (h >> 5) % 5; // 0..4
  const past_defaults = credit_score < 590;
  const bureau_status =
    credit_score >= 750
      ? "ACTIVE_EXCELLENT"
      : credit_score >= 680
      ? "ACTIVE_GOOD"
      : credit_score >= 610
      ? "ACTIVE_MODERATE"
      : "HIGH_RISK_DELINQUENT";

  return {
    id_number: idNumber,
    credit_score,
    credit_utilization_pct,
    active_loans_count,
    past_defaults,
    bureau_status,
    fetched_at: now,
    endpoint,
  };
}
