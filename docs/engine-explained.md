# How the Readlexia engine works

This explains the phonics engine (`packages/engine/`) in plain language, with small worked
examples. It covers what the panel is most likely to ask about: how words are broken into
sounds and syllables, how the app decides that a skill is mastered, and how an AI-made
passage is checked.

The engine is our own TypeScript code. It runs on the phone with no internet and calls no
outside service. The backend uses the same code.

---

## 1. The five skills

The skills follow the order in the paper. Each skill opens only after the one before it is
mastered.

| Skill | Name                                           | What it adds                                                             | Longest word in a passage |
| ----- | ---------------------------------------------- | ------------------------------------------------------------------------ | ------------------------- |
| 1     | Short vowels and simple words                  | single consonants, the five short vowels, ff/ll/ss/zz, qu, plural -s     | 1 syllable, no blends     |
| 2     | Blends and digraphs                            | st, bl, str…; sh, ch, th, ck, ng                                         | 1 syllable                |
| 3     | Silent-e and syllable types                    | a_e, i_e…; open syllables (go); y as a vowel; consonant-le; soft c and g | 2 syllables               |
| 4     | Vowel teams and r-controlled vowels            | ai, ee, oa, igh, ou, oi…; ar, or, er, ir, ur                             | 2 syllables               |
| 5     | Multisyllable words with prefixes and suffixes | un-, re-, dis-…; -ing, -ed, -ful, -tion…                                 | any length                |

The skill order, every letter pattern and every word are drafts. They stay **pending**
until the evaluator, Ms. Breiana Tampos, approves them (see `docs/evaluator-review/`).

---

## 2. Letters and sounds

A **grapheme** is the letter or letter group that spells one sound: "sh" in _ship_, "igh"
in _night_, "a_e" in _make_ (an a and an e that work together across a consonant).

A **blend** such as "str" is three graphemes (s, t, r), because each letter keeps its own
sound. The old web version treated "str" as one sound. That was one of the bugs in the
audit.

### Where the sounds come from

The sounds of real words come from the **CMU Pronouncing Dictionary**, a free
pronunciation dictionary from Carnegie Mellon University. We bundle a subset of 34,824
common words. Its licence allows this as long as the licence text is kept, which it is.
The app will also show it on a licences screen.

The sounds are never guessed letter by letter. The engine lines each grapheme up with the
dictionary sounds and accepts the result only when every grapheme gets a sound pairing we
know.

_Example:_ _night_ is N AY T in the dictionary, so the graphemes line up as
n → /n/, igh → /aɪ/, t → /t/.

Pseudo-words (made-up words such as _tib_) are not in any dictionary. The team wrote
their sounds from the sound each pattern is taught to make. A test checks that the
written sounds really match the spelling.

---

## 3. Splitting words into syllables

Each vowel sound is the heart of one syllable. The splitter then decides where each break
goes, in this order:

1. **Exceptions table.** A few words do not follow the rules, so their splits are written
   by hand: Wednes-day, peo-ple, busi-ness, choc-o-late, veg-e-ta-ble.
2. **Word parts.** Prefixes, suffixes and the two halves of compound words get a break
   (re-mem-ber, some-thing, help-ful), but only when the sounds of the parts add up to
   the sound of the whole word. That is why _father_ is never split fat-her.
3. **Consonants between two vowel sounds:**
   - **No consonant:** split between the vowels (li-on).
   - **One consonant:**
     - If the first vowel is short and stressed, it keeps the consonant (cab-in, lem-on).
     - Otherwise the consonant starts the next syllable (ro-bot, mu-sic).
   - **Two or more consonants:**
     - Doubled letters split (rab-bit).
     - A blend stays together (hun-dred).
     - Other groups split (sand-wich, pump-kin).
   - **A consonant before -le** joins it (ta-ble, lit-tle). A "ck" stays behind (pick-le).
4. **Capitals and punctuation are kept.** "Wednesday," becomes Wednes-day plus the comma.
   The old version lowercased words and glued punctuation onto them.

### Worked example: _elephant_

- **Sounds from the dictionary:** EH L AH F AH N T, which has three vowel sounds and so
  three syllables.
- **e-l-e:** the first e is short and stressed, so it keeps the l: **el**.
- **e-ph-a:** the second e is weak (a schwa) and "ph" is one consonant sound, so it starts
  the next syllable: **e** | **phant**.
- **Result:** el-e-phant. The old splitter got this word wrong.

The splitter must reproduce a hand-checked list of 428 words exactly. The list includes
every word the audit found split wrong: beau-ti-ful, to-geth-er, re-mem-ber, el-e-phant,
ques-tion, ta-ble, lit-tle, Wednes-day, and others. All 428 pass.

---

## 4. Syllable types (one label per syllable)

Each syllable gets its own label. The old version gave one label to the whole word.

| Type         | How we recognise it                                                                     | Examples                             |
| ------------ | --------------------------------------------------------------------------------------- | ------------------------------------ |
| closed       | a single vowel with a consonant after it                                                | cat, **hap**-py                      |
| open         | a single vowel at the end of the syllable (y counts as a vowel when it sounds like one) | go, the, **ti**-ger, hap-**py**, fly |
| silent-e     | a vowel and an e working together across one consonant                                  | make, these                          |
| vowel team   | two or more letters making one vowel sound                                              | rain, night, free                    |
| r-controlled | a vowel followed by r                                                                   | car, bird, ti-**ger**                |
| consonant-le | a consonant + le at the end of a word                                                   | ta-**ble**, lit-**tle**              |

_Example:_ _tiger_ → **ti** (open) + **ger** (r-controlled).

---

## 5. Knowing when a skill is learned: Bayesian Knowledge Tracing

After every answer the app updates one number per skill, **P(L)**: its estimate of the
chance that the learner knows the skill. The formulas are the standard ones from the
paper:

- **Right answer:** P = P(L)(1 − S) ÷ [P(L)(1 − S) + (1 − P(L)) G]
- **Wrong answer:** P = P(L) S ÷ [P(L) S + (1 − P(L)) (1 − G)]
- **Then learning:** new P(L) = P + (1 − P) T

The starting values are below. The paper says they are tuned during testing; these were
picked with the simulation in section 6.

| Symbol | Meaning                                                                 | Value |
| ------ | ----------------------------------------------------------------------- | ----- |
| P(L0)  | chance the skill is already known at the start                          | 0.10  |
| T      | chance of learning from one practice item                               | 0.05  |
| S      | chance of a slip: a wrong answer although the skill is known            | 0.10  |
| G      | chance of a lucky guess: a right answer although the skill is not known | 0.30  |

### Worked example (by hand)

The learner starts at P(L) = 0.10 and answers **right**:

- **Top:** 0.10 × (1 − 0.10) = 0.09
- **Bottom:** 0.09 + (1 − 0.10) × 0.30 = 0.09 + 0.27 = 0.36
- **Divide:** P = 0.09 ÷ 0.36 = **0.25**
- **Learning step:** 0.25 + (1 − 0.25) × 0.05 = 0.25 + 0.0375 = **0.2875**

Now suppose P(L) = 0.5702 and the learner answers **wrong**:

- **Top:** 0.5702 × 0.10 = 0.05702
- **Bottom:** 0.05702 + 0.4298 × 0.70 = 0.05702 + 0.30086 = 0.35788
- **Divide:** P = 0.05702 ÷ 0.35788 = 0.1593
- **Learning step:** 0.1593 + 0.8407 × 0.05 = **0.2014**

The answers right, right, wrong, right, right take P(L) through 0.2875, 0.5702, 0.2014,
0.4591, 0.7322. The unit tests check this sequence (to 4 decimal places) and other
hand-calculated values (to 12 decimal places).

### Mastery

A skill is **mastered** when both of these are true:

1. P(L) has reached **0.95**, after at least 15 answers.
2. The learner passes the **Pseudo-Word Decoding check**: at least **4 of 5** new
   pseudo-words read right.

Pseudo-words are used because they cannot be memorised; the learner has to decode them.
If the check is not passed, practice simply continues, and the next check comes only
after P(L) is back at 0.95 and 10 more answers have been given. A new check never reuses
the pseudo-words from the last one. No score or "fail" message is shown.

### What the app does next

After each answer, the first rule that applies decides the next step:

1. A mastery check is running → continue it.
2. Words are due for review → **review** (oldest first).
3. The mastery check is due → start it.
4. The skill is mastered → **move on** (the next skill opens).
5. The learner is struggling (2 or fewer right in the last 5 answers, or P(L) went down 3
   times in a row) → **slow down**: easier items first (real words before pseudo-words,
   shorter words first) and extra help on.
6. Otherwise → **practise** the current skill.

### Spaced repetition

A word answered wrong goes on the review list, due the next day. Each right answer in
review pushes it further out: 1 → 3 → 7 → 14 → 30 days. A right answer at 30 days
removes it from the list. A wrong answer starts it again at 1 day.

---

## 6. Simulation: does mastery mean something?

The brief asked for proof that a learner who answers right 90% of the time reaches
mastery and one at 30% does not. The test simulates 2,000 learners of each kind with a
fixed random seed, so the result is the same on every run.

| Learner               | Limit       | Reached mastery           | Typical number of answers |
| --------------------- | ----------- | ------------------------- | ------------------------- |
| right 90% of the time | 60 answers  | **2,000 of 2,000 (100%)** | 20 (median)               |
| right 30% of the time | 200 answers | **23 of 2,000 (1.15%)**   | (not reached)             |

**An honest limit.** A guessing learner can still pass, rarely, after a long lucky streak.
BKT alone has no memory of earlier answers, so a lucky streak lifts P(L) just as real
learning does. The 4-of-5 pseudo-word check and the 15-answer minimum keep this to about
1 in 90 learners over 200 answers. The test allows at most 2%.

---

## 7. Checking AI-made passages (decodability)

An AI-made passage is shown only if every word in it passes. A word passes if it is on
the high-frequency word list of the current or an earlier level (sight words like _the_,
_said_, _was_), or if all three checks below pass.

1. **Spelling:**
   - The word is split into graphemes from left to right, always taking the longest one
     taught so far ("tch" before "ch" before "c").
   - It fails if no taught grapheme fits.
2. **Sound:**
   - The word must be in the bundled dictionary.
   - Its real sounds must match the sounds taught for those graphemes. This catches words
     that look regular but are not: _bread_ (ea says /ɛ/, not /i/), _was_ and _come_.
   - A vowel followed by r (_for_, _car_) waits until skill 4.
3. **Shape:**
   - Words can have 1 syllable in skills 1–2, 2 in skills 3–4, and any number in skill 5.
   - Blends are allowed from skill 2 (plural -s is fine from skill 1).
   - Prefixes and suffixes are allowed from skill 5.

Numbers, symbols and letters from other languages make a passage fail. When a passage
fails, the checker lists every failing word and the reason. The AI feature (a later phase)
will use that list when it asks for a new passage, and after a few tries it will fall back
to a passage bundled with the app.

### Accepted at skill 1

> Sam had a red hat. The cat sat on it.

- _a_ and _The_ are high-frequency words for level 1.
- Every other word uses only short vowels and single consonants, and its dictionary
  sounds match (cat = /k/ /æ/ /t/).
- **Result: accepted.**

### Rejected at skill 1

> The green bird sat in a tree.

| Word  | Result   | Why                                                              |
| ----- | -------- | ---------------------------------------------------------------- |
| green | rejected | "ee" says /i/, a vowel team (skill 4); "gr" is a blend (skill 2) |
| bird  | rejected | "ir" is an r-controlled vowel (skill 4)                          |
| tree  | rejected | "ee" is a vowel team (skill 4); "tr" is a blend (skill 2)        |

- **Result: rejected.** The same sentence passes at skill 4.

A note on step 1: with spelling alone, _green_ would pass at skill 1 as g-r-e-e-n, because
g, r, e and n are all skill-1 letters. Only the sound check shows that "ee" here is one
sound. That is why the checker uses both spelling and sound. (Logged as a refinement in
the deviations log, D7.)

---

## 8. The word bank

The bundled word bank (content version 1) has **704** items across the five skills:

| Skill | Real words | Pseudo-words | High-frequency words |
| ----- | ---------- | ------------ | -------------------- |
| 1     | 100        | 35           | 29                   |
| 2     | 94         | 36           | 24                   |
| 3     | 100        | 22           | 16                   |
| 4     | 95         | 33           | 15                   |
| 5     | 75         | 20           | 10                   |

Every item has its graphemes, sounds, syllables and syllable types, all computed by the
engine itself.

- **Real words:** a test checks that each one can be decoded at its skill but not at the
  skill before.
- **Pseudo-words:** each one is checked against the full CMU dictionary (about 126,000
  words). It must not be a real word, must not sound like one (no "fone"), and must not
  contain or sound like a word on a blocked list of offensive words.

**Safeguard 4.** Every item is **pending**.

- **Release builds** show learners only **approved** items, so they show no practice
  words until the evaluator approves them.
- **Debug builds** may show pending items for testing.
- **Updates:** when the evaluator approves or edits items, the content version goes up.
  The app switches to a newer version on sync only if it passes the same validity checks.
  Otherwise it keeps the bundled copy.

---

## 9. How it is tested

- **653 automated tests.** They cover every module, including:
  - all 428 golden syllable splits;
  - the BKT values above;
  - the simulation;
  - the full seed bank, rebuilt and compared item by item.
- **Coverage is 100%** of statements, branches, functions and lines. The test run fails
  if coverage drops below 100%.
- **No phone, browser or Node features in the engine code.** The compiler and the lint
  rules both block them, so the same code runs on the phone and on the server.

---

## 10. Known limits (said plainly)

- **American English sounds.** The dictionary is American English. A few words may sound
  different in Philippine English; the evaluator can flag them, and the exceptions table
  can fix them.
- **Two splitting conventions.**
  - -er and -y are not treated as suffixes, because too many words only look like they
    end in one (butt-er, part-y). So the splitter writes tea-cher and rai-ny.
  - A weak (unstressed) short vowel does not keep the next consonant (ba-nan-a).
  - Both are listed for the evaluator to confirm.
- **Words not in the dictionary.** About 2,400 common words could not be lined up with
  our letter-sound pairs: mostly abbreviations, loanwords and words over 4 syllables. They
  were left out of the bundled dictionary, so AI passages cannot use them unless they are
  added to a high-frequency list.
- **Rare lucky mastery.** Section 6 gives the rate.
- **Starting settings.** The BKT values and the 4-of-5 check are starting settings, to be
  tuned with real learners.
