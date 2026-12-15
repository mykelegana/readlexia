/**
 * Golden syllable list: hand-checked splits the splitter must reproduce exactly.
 * Convention: the one used to teach decoding (rules below), which differs from
 * dictionary hyphenation in places (lem-on, not le-mon). Pending evaluator review.
 *
 * Two conventions to note for review:
 * - -er and -y are not treated as suffixes (too many words only look like base + suffix:
 *   butt-er, corn-er, part-y), so the consonant rules split them: tea-cher, rea-der,
 *   tal-ler, san-dy, rai-ny.
 * - A short vowel keeps the next consonant only when it carries the main stress
 *   (lem-on, cab-in), so weak vowels split before it: ba-nan-a, hos-pi-tal.
 *
 * Each group names the rule it exercises. "audit-9.1" holds every word the old web
 * splitter got wrong (docs/AUDIT_REPORT.md section 9.1).
 */

export type GoldenRule =
  | 'one-syllable'
  | 'vc-cv'
  | 'v-cv'
  | 'vc-v'
  | 'v-v'
  | 'blend-kept'
  | 'cluster-split'
  | 'doubled'
  | 'consonant-le'
  | 'silent-e'
  | 'vowel-team'
  | 'r-controlled'
  | 'y-as-vowel'
  | 'prefix'
  | 'suffix'
  | 'compound'
  | 'unit'
  | 'multisyllable'
  | 'exception'
  | 'audit-9.1';

export interface GoldenEntry {
  /** Expected split, syllables joined with "-". Capitals are kept. */
  readonly split: string;
  readonly rule: GoldenRule;
}

function group(rule: GoldenRule, splits: string): GoldenEntry[] {
  return splits
    .trim()
    .split(/\s+/)
    .map((split) => ({ split, rule }));
}

export const GOLDEN_SYLLABLES: readonly GoldenEntry[] = [
  ...group(
    'audit-9.1',
    `beau-ti-ful to-geth-er re-mem-ber el-e-phant ques-tion stu-dents some-thing
     gov-ern-ment in-for-ma-tion in-ter-est-ing hap-pened sand-wich di-no-saur mu-sic
     ta-ble lit-tle Wednes-day street splash free rain boat team make write knee night
     duck sing ball school the see three i-de-a ra-di-o hap-py fly gym`,
  ),
  ...group(
    'one-syllable',
    `cat bed sit hot dog cup fox jam yes quit bell miss buzz off has ship chin catch thin
     that when pink graph stop flag crab spring string plant jump hand best lamp milk
     Sam He go she me we no so jumped played baked named dance large badge fence edge
     knife`,
  ),
  ...group(
    'vc-cv',
    `nap-kin bas-ket pic-nic sun-set in-sect dis-tant con-test den-tist chap-ter sub-ject
     win-dow fif-ty hel-met nut-meg pen-cil plas-tic tem-per gob-let`,
  ),
  ...group(
    'vc-v',
    `lem-on cab-in sev-en vis-it rob-in cam-el wag-on plan-et liz-ard mag-ic rap-id lev-el
     riv-er nev-er cov-er mon-ey hab-it met-al com-et sol-id fam-i-ly lil-y cit-y bod-y
     ver-y an-y rel-ish shad-ow med-al`,
  ),
  ...group(
    'v-cv',
    `ro-bot pi-lot ti-ger pa-per o-pen ze-bra ba-con fe-ver mo-ment si-lent hu-man
     stu-dent e-ven la-zy cra-zy spi-der la-bel to-tal fi-nal ho-tel be-gin be-fore a-go
     a-bout a-way a-sleep e-qual pro-gram de-cide ba-by ti-ny la-dy po-ny gra-vy
     to-day to-ma-to po-ta-to ba-nan-a`,
  ),
  ...group('v-v', 'li-on di-et po-em cre-ate qui-et gi-ant di-al tri-al ru-in flu-id'),
  ...group(
    'blend-kept',
    `se-cret a-pron hun-dred chil-dren mon-ster pil-grim com-plete con-trol ex-plain
     de-scribe um-brel-la hun-gry as-tro-naut`,
  ),
  ...group(
    'cluster-split',
    'pump-kin ath-lete prob-lem kitch-en chick-en jack-et rock-et pock-et tick-et buck-et',
  ),
  ...group(
    'doubled',
    `rab-bit muf-fin kit-ten pen-ny fun-ny sil-ly pup-py val-ley yel-low pil-low
     fol-low let-ter but-ter sum-mer din-ner ham-mer les-son hel-lo mit-ten`,
  ),
  ...group(
    'consonant-le',
    `can-dle puz-zle sim-ple un-cle ap-ple bub-ble pur-ple tur-tle gig-gle jun-gle
     tick-le pick-le buck-le ti-tle bot-tle mid-dle pad-dle peb-ble sam-ple sin-gle an-kle
     cir-cle ea-gle nee-dle nim-ble cat-tle pud-dle ca-ble rat-tle`,
  ),
  ...group(
    'silent-e',
    `cup-cake sun-rise in-side mis-take ex-plode es-cape in-vite pan-cake
     sun-shine base-ball side-walk home-work late-ly safe-ly hope-ful use-ful care-ful`,
  ),
  ...group(
    'vowel-team',
    `rain-bow sea-son pea-nut team-work rain-coat mail-box cow-boy out-side tea-cher
     rea-der eat-ing rail-road sail-boat oat-meal play-ground mon-key don-key tur-key
     chim-ney hon-ey Sun-day Mon-day Fri-day mead-ow el-bow`,
  ),
  ...group(
    'r-controlled',
    `gar-den mar-ket par-ty car-pet for-est cor-ner sis-ter num-ber win-ter sil-ver
     cir-cus per-son doc-tor dol-lar ar-tist star-fish birth-day sur-prise fin-ger an-gry`,
  ),
  ...group('y-as-vowel', 'my by try cry sky can-dy win-dy san-dy rai-ny ti-dy co-zy ru-by sha-dy'),
  ...group(
    'prefix',
    `un-hap-py un-lock re-turn pre-heat mis-spell non-stop sub-way dis-a-gree re-make
     re-port dis-cov-er un-der-stand un-fair re-read`,
  ),
  ...group(
    'suffix',
    `help-ful help-less kind-ness dark-ness sad-ness care-less quick-ly slow-ly soft-ly
     fast-est tal-ler small-est play-ing jump-ing read-ing sing-ing want-ed land-ed need-ed
     paint-ed box-es wish-es bench-es stopped run-ning sit-ting swim-ming hop-ping ba-king
     ma-king ri-ding hi-king mo-ving sad-ly won-der-ful ex-cite-ment a-part-ment`,
  ),
  ...group('compound', `foot-ball bed-room pop-corn back-pack home-made`),
  ...group(
    'unit',
    `na-tion ac-tion mo-tion sta-tion lo-tion va-ca-tion ad-di-tion pic-ture na-ture
     fu-ture ad-ven-ture cap-ture mix-ture fur-ni-ture vi-sion tel-e-vi-sion man-sion
     fa-mous dan-ger-ous`,
  ),
  ...group(
    'multisyllable',
    `bas-ket-ball but-ter-fly im-por-tant yes-ter-day Sat-ur-day Sep-tem-ber No-vem-ber
     Oc-to-ber De-cem-ber af-ter-noon com-pu-ter an-i-mal hos-pi-tal en-e-my tel-e-phone
     dif-fer-ent ev-er-y`,
  ),
  ...group('exception', 'peo-ple busi-ness choc-o-late veg-e-ta-ble'),
];
