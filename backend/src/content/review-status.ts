/** Safeguard 4: content drafted by the team stays pending until the evaluator approves it. */
export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
