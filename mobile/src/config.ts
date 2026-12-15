/**
 * True only in debug builds. Pending (not yet evaluator-approved) skills and words are
 * shown only then (Safeguard 4 in CLAUDE.md).
 */
export const INCLUDE_PENDING_CONTENT: boolean = __DEV__;
