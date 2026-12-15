/**
 * Hand-written seed lists, drafted by the team's assistant and PENDING evaluator review.
 *
 * Real words: chosen for young readers; scripts/build-seed.ts takes their sounds from the
 * CMU dictionary and keeps only words that are decodable at their skill and not at the
 * skill before.
 * Pseudo-words: their sounds are written by hand from the taught sound of each grapheme
 * (that is what makes them fair decoding items). The builder checks that they line up
 * with the skill's sound pairings, are not real words, do not sound like real words, and
 * are not offensive.
 */
import type { SkillId } from '../src/skills';

export interface PseudoWordSource {
  readonly word: string;
  /** ARPAbet with stress digits, for example "T IH1 B". */
  readonly sounds: string;
}

export interface SkillSeedSource {
  readonly real: readonly string[];
  readonly pseudo: readonly PseudoWordSource[];
}

function words(list: string): string[] {
  return list.trim().split(/\s+/);
}

function pseudo(list: string): PseudoWordSource[] {
  return list
    .trim()
    .split(/\s*;\s*/)
    .filter((entry) => entry !== '')
    .map((entry) => {
      const [word, sounds] = entry.split('=').map((part) => part.trim()) as [string, string];
      return { word, sounds };
    });
}

export const SEED_SOURCE: Readonly<Record<SkillId, SkillSeedSource>> = {
  1: {
    real: words(`
      cat bat hat mat rat sat pan man can fan map cap tap nap bag rag tag jam ham van
      bed red wet pet net ten hen pen leg beg web yes vet big dig pig wig sit hit kit
      lip tip zip win pin fin six mix kid lid fox box hot pot dot log dog hop mop top
      sun run fun bun cup pup mud bus hug bug rug jug nut cut hut gum quit quiz bell
      well tell fell hill fill will doll miss kiss mess boss buzz jazz off puff cuff
      wax tax yam has his`),
    pseudo: pseudo(`
      tib = T IH1 B; zot = Z AA1 T; fep = F EH1 P; vog = V AA1 G; jep = JH EH1 P;
      yat = Y AE1 T; wib = W IH1 B;
      zuff = Z AH1 F; vun = V AH1 N; mip = M IH1 P; tob = T AA1 B;
      ped = P EH1 D; ruv = R AH1 V; fid = F IH1 D; lup = L AH1 P;
      baf=B AE1 F;
      bep=B EH1 P;
      daf=D AE1 F;
      dup=D AH1 P;
      feg=F EH1 G;
      gim=G IH1 M;
      gop=G AA1 P;
      hib=HH IH1 B;
      jag=JH AE1 G;
      kig=K IH1 G;
      lub=L AH1 B;
      meb=M EH1 B;
      nid=N IH1 D;
      pab=P AE1 B;
      sog=S AA1 G;
      vem=V EH1 M;
      wap=W AE1 P;
      yod=Y AA1 D;
      zet=Z EH1 T;
      zib=Z IH1 B`),
  },
  2: {
    real: words(`
      ship shop fish dish wish shed chin chop chip rich much lunch bench catch match
      thin thick bath math with that this then them when which whip duck back sock kick
      neck rock ring sing king long song bang pink sink bank junk thank graph stop step
      flag frog crab drum plan clap snap swim spin slip trip glad grab brick black block
      spot skip plant jump hand best lamp milk tent desk mask nest gift belt help list
      string splash scrap spring strap ball tall call fall wall small chest twist crust
      shrimp`),
    pseudo: pseudo(`
      blim = B L IH1 M; shog = SH AA1 G; thep = TH EH1 P; chab = CH AE1 B; frid = F R IH1 D;
      glep = G L EH1 P; drup = D R AH1 P; smig = S M IH1 G;
      sneck = S N EH1 K; quish = K W IH1 SH; splom = S P L AA1 M; strab = S T R AE1 B;
      chank = CH AE1 NG K; thung = TH AH1 NG;
      brizz = B R IH1 Z; gleck = G L EH1 K; plond = P L AA1 N D;
      whid = W IH1 D;
      cleb=K L EH1 B;
      drap=D R AE1 P;
      flun=F L AH1 N;
      frex=F R EH1 K S;
      grot=G R AA1 T;
      plen=P L EH1 N;
      sleg=S L EH1 G;
      stim=S T IH1 M;
      trum=T R AH1 M;
      thim=TH IH1 M;
      shub=SH AH1 B;
      chiff=CH IH1 F;
      fump=F AH1 M P;
      kesh=K EH1 SH;
      nend=N EH1 N D;
      tilp=T IH1 L P;
      vash=V AE1 SH;
      zelp=Z EH1 L P`),
  },
  3: {
    real: words(`
      make cake lake name game gate cave bike kite time line ride five home hope rope bone
      note rule tune cute mule cube these robot music pilot open zebra bacon
      tulip fly cry try sky dry happy puppy funny sunny penny baby lady tiny gym table
      little candle puzzle simple apple bubble giggle jungle tickle pickle bottle middle
      title cable city face race ice nice rice page cage huge dance fence badge edge bridge
      rabbit napkin basket picnic muffin kitten sunset insect contest dentist lemon cabin
      seven visit robin camel wagon planet magic level cupcake sunrise pancake athlete
      complete invite`),
    pseudo: pseudo(`
      tife = T AY1 F; zote = Z OW1 T; mupe = M Y UW1 P; vade = V EY1 D;
      nime = N AY1 M; sobe = S OW1 B; vake = V EY1 K; pife = P AY1 F; fady = F EY1 D IY0; gimby = G IH1 M B IY0; smy = S M AY1; daple = D EY1 P AH0 L; bopple = B AA1 P AH0 L; tibble = T IH1 B AH0 L;
      gance = G AE1 N S; lomet = L AA1 M AH0 T; pidden = P IH1 D AH0 N; tazy = T EY1 Z IY0;
      tabix = T AE1 B IH0 K S; rotel = R OW1 T AH0 L; mipkin = M IH1 P K IH0 N;
      zuntle = Z AH1 N T AH0 L`),
  },
  4: {
    real: words(`
      rain train paint tail day play stay tree green sheep feet team read beach leaf boat
      coat road soap toe snow grow cow down town night light high pie tie moon food spoon
      book cook foot blue glue new few out house mouth coin oil boy toy saw draw key car
      star park farm fork corn horse more store her fern bird girl shirt fur burn turn hair
      chair care share hear deer knee knot knock write wrap rainbow garden tiger paper
      market party carpet corner sister winter number letter butter summer dinner doctor
      birthday`),
    pseudo: pseudo(`
      moaf = M OW1 F; theep = TH IY1 P; gight = G AY1 T; zoip = Z OY1 P; forp = F AO1 R P; sirm = S ER1 M;
      gurp = G ER1 P; nerch = N ER1 CH; bairt = B EH1 R T; kneb = N EH1 B;
      veam = V IY1 M; skay = S K EY1; jirt = JH ER1 T; snoy = S N OY1; feap = F IY1 P;
      baif=B EY1 F;
      dirm=D ER1 M;
      fooch=F UW1 CH;
      goid=G OY1 D;
      meeb=M IY1 B;
      nurp=N ER1 P;
      poun=P AW1 N;
      tark=T AA1 R K;
      voam=V OW1 M;
      vord=V AO1 R D;
      loib=L OY1 B;
      droon=D R UW1 N;
      flaip=F L EY1 P;
      fream=F R IY1 M;
      sleen=S L IY1 N;
      slarb=S L AA1 R B;
      steek=S T IY1 K;
      snurg=S N ER1 G`),
  },
  5: {
    real: words(`
      unhappy unlock return nonstop subway disagree rewrite refill helpful helpless kindness
      darkness sadness careless quickly slowly softly fastest smallest playing jumping
      reading singing landed needed painted boxes wishes benches jumped played
      stopped running sitting swimming hopping baking making riding nation action motion
      station lotion vacation addition picture nature future adventure capture mixture
      vision famous dangerous important yesterday basketball butterfly computer
      animal hospital enemy telephone information remember together elephant umbrella
      banana tomato potato dinosaur fantastic invention`),
    pseudo: pseudo(`
      plotion = P L OW1 SH AH0 N; dremture = D R EH1 M CH ER0; bontion = B AA1 N SH AH0 N;
      vention = V EH1 N SH AH0 N; gremous = G R IY1 M AH0 S; flimbered = F L IH1 M B ER0 D;
      tobilant = T AA1 B AH0 L AH0 N T;
      lomitex = L AA1 M AH0 T EH2 K S; sandeboll = S AE1 N D AH0 B AA2 L;
      pemmicon = P EH1 M AH0 K AA2 N; rindoshel = R IH1 N D AH0 SH EH2 L;
      spaction = S P AE1 K SH AH0 N; glostured = G L AA1 S CH ER0 D;
      fintamus = F IH1 N T AH0 M AH0 S; zappatock = Z AE1 P AH0 T AA2 K;
      motexing = M OW1 T EH0 K S IH0 NG; clandipot = K L AE1 N D AH0 P AA2 T;
      wumbelton = W AH1 M B AH0 L T AH0 N; trispadent = T R IH1 S P AH0 D AH0 N T;
      dobbinture = D AA1 B AH0 N CH ER0`),
  },
};
