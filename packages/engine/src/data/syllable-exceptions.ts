/**
 * Words whose spelling does not line up with their sounds, so the rules cannot split
 * them, with hand-checked splits. Pending evaluator review (Safeguard 4).
 * Lowercase; the splitter restores the original capitals (Wednes-day).
 */
export const SYLLABLE_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = {
  business: ['busi', 'ness'],
  chocolate: ['choc', 'o', 'late'],
  people: ['peo', 'ple'],
  vegetable: ['veg', 'e', 'ta', 'ble'],
  wednesday: ['wednes', 'day'],
};
