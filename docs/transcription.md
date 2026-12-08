# Russian pronunciation transcription: style guide

This guide defines how the `ruPron` field is written. Every item
and every dialogue line follows it. The validation script checks
the parts that can be checked automatically (see the end).

## 1. Principles

1. **Reference accent: General American** (the default en-US
   voice). IPA and `ruPron` always describe the same accent.
2. **Closest Russian letters only.** No invented symbols, no
   Latin letters, no ъ/ь tricks, no apostrophes.
3. **Readable first.** A learner should be able to read the
   line aloud at first sight. When precision and readability
   conflict, readability wins, as long as a native speaker
   would still understand the result.
4. **Phrases are written as spoken**: weak forms, natural
   rhythm, but each English word stays a separate Russian
   word (no merging), so the learner can match the two.
5. Punctuation of the English (`?`, `!`, `,`) is copied.
   `ruPron` is all lower-case.

## 2. Stress

- Stress is marked with an **acute accent** (combining U+0301)
  on the stressed vowel: «фа́рмэси».
- **Every word of two or more syllables gets exactly one
  mark**: «до́ктэр», «прискри́пшн».
- **In phrases, every main (content) word is marked, even if
  it has one syllable**: nouns, main verbs, adjectives,
  adverbs, numbers, question words (where, how, what), «not»
  and «no», and «please», «yes», «hi»:
  «кэн ай хэ́в зэ би́л, пли́з?».
- **Small (function) words stay unmarked** when they have one
  syllable: a, an, the, I, you, he, it, we, they, my, your,
  is, are, am, do, does, can, will, have (helper), to, for,
  of, in, on, at, and, or, but, some, this, that.
- A single word on its own (a vocabulary item) is always
  marked, even if it has one syllable: «би́л», «ба́с».
- **Compounds** said like one word (bus stop, ice cream,
  credit card, post office) get **one** mark, on the stressed
  part: «ба́с стоп», «а́йс крим». If the second part has two
  or more syllables, it keeps its own mark, and the IPA puts
  `ˌ` before that part's stressed syllable: cough syrup
  /ˈkɔːf ˌsɪrəp/ «ко́ф си́рэп», side effects /ˈsaɪd ɪˌfekts/
  «са́йд ифэ́ктс».
- Otherwise `ˌ` is not used: a word gets only its main
  stress (information /ɪnfərˈmeɪʃən/).
- **ё is always stressed** and counts as the mark; write no
  extra accent on it. Write ё only in a stressed syllable;
  unstressed, use э.
- **IPA uses the same rule**: `ˈ` before the stressed syllable
  of every marked word. So the number of `ˈ` and `ˌ` in `ipa`
  equals the number of stress marks in `ruPron`; the
  validation script checks this.

## 3. Vowels (General American)

In the tables of sections 3–5, stress marks on one-syllable
examples are left out to keep them easy to scan.

| Sound | IPA | Russian | Examples |
|---|---|---|---|
| short a (cat) | æ | э | thank «сэнк», have «хэв», bag «бэг» |
| e (bed) | e | э | ten «тэн», help «хэлп», egg «эг» |
| i (sit), ee (see) | ɪ, iː | и | is «из», bill «бил», please «плиз» |
| u (book), oo (food) | ʊ, uː | у | good «гуд», food «фуд» |
| u (cup) | ʌ | а | bus «бас», cup «кап», money «ма́ни» |
| a (father, car) | ɑː | а | car «кар», pharmacy «фа́рмэси» |
| o (stop, hot) | ɑː | о | stop «стоп», doctor «до́ктэр», hot «хот» |
| aw (call, water) | ɔː | о | call «кол», water «уо́тэр» |
| schwa | ə | э | the «зэ», a «э», pharmacy «фа́рмэси» |
| er (bird, nurse) | ɝː / ɚ | ёр stressed, эр unstressed | nurse «нёрс», first «фёрст», doctor «до́ктэр» |

Notes:

- GA uses /ɑː/ in both *father* and *stop*. We write «а» when
  the English spelling has **a** and «о» when it has **o**.
  This is what learners expect, and it is understood in every
  accent.
- Vowel length (iː vs ɪ, uː vs ʊ) is not shown.
- Schwa before a final **n** or **l** after a consonant is
  dropped when that is how it is spoken: -tion «шн»
  (prescription «прискри́пшн»), -ble «бл» (table «тэ́йбл»),
  apple «э́пл». Elsewhere schwa is «э».

### Diphthongs

| IPA | Russian | Examples |
|---|---|---|
| eɪ | эй | day «дэй», name «нэйм» |
| aɪ | ай | I «ай», time «тайм» |
| ɔɪ | ой | boy «бой» |
| aʊ | ау | how «хау», now «нау» |
| oʊ | оу | no «ноу», go «гоу», cold «коулд» |

### Vowel + r (GA is rhotic: r is always written)

| IPA | Russian | Examples |
|---|---|---|
| ɪr | ир | here «хир», near «нир» |
| er | эр | where «уэр», there «зэр», hair «хэр» |
| ɑːr | ар | car «кар», card «кард» |
| ɔːr | ор | four «фор», morning «мо́рнинг» |
| ʊr | ур | sure «шур», tour «тур» |
| aɪr | айр | fire «файр» |

## 4. Consonants

| Sound | Russian | Examples |
|---|---|---|
| th in *thank* θ | с | thank «сэнк», three «сри» |
| th in *the* ð | з | the «зэ», this «зис» |
| w before a vowel | у | where «уэр», water «уо́тэр», twenty «туэ́нти» |
| w before the oo sound (ʊ, uː) | в | would «вуд», woman «ву́мэн» |
| h | х | help «хэлп», how «хау» |
| ŋ (ng) | нг; before k/g: н | morning «мо́рнинг», thank «сэнк» |
| tʃ (ch) | ч | cheese «чиз», check «чек» |
| dʒ (j) | дж | juice «джус», large «лардж» |
| ʃ (sh) | ш | shop «шоп», sure «шур» |
| ʒ | ж | usually «ю́жуэли» |
| j (y) + vowel | е, ю, я, йо | yes «ес», you «ю», your «юр», yogurt «йо́угэрт» |
| l | л (never ль) | bill «бил», milk «милк» |
| t between vowels (flap) | т | water «уо́тэр», city «си́ти» |

- Consonants after which a Russian reader would soften
  (т, д, н, л, с, з, р before е) use **э**, not е:
  «тэн», not «тен». Exception: after ч and ш, use е
  («чек», «шеф»).
- Final voiced consonants are written as voiced (bag «бэг»,
  need «нид»); English does not devoice them.
- Double letters in English are single in Russian
  (dinner «ди́нэр», bill «бил»).

## 5. Weak forms in phrases

In phrases these words use their usual weak, unstressed form:

| Word | Weak form |
|---|---|
| a / an | э / эн |
| the | зэ (before a vowel sound: зи) |
| can (not at the end) | кэн |
| and | энд |
| of | эв |
| to | ту |
| for | фор |
| from | фрэм |
| some | сэм |
| you / your | ю / юр |
| are | ар |
| have (helper verb) | хэв |

Contractions are written as spoken: I'm «айм», don't
«доунт», I'd like «айд лайк», it's «итс».

## 6. Calibration examples

| English | IPA | По-русски | Перевод |
|---|---|---|---|
| Thank you | /ˈθæŋk juː/ | сэ́нк ю | Спасибо |
| pharmacy | /ˈfɑːrməsi/ | фа́рмэси | аптека |
| bill | /ˈbɪl/ | би́л | счёт |
| Where is the bus stop? | /ˈwer ɪz ðə ˈbʌs stɑːp/ | уэ́р из зэ ба́с стоп? | Где автобусная остановка? |
| Can I have the bill, please? | /kən aɪ ˈhæv ðə ˈbɪl ˈpliːz/ | кэн ай хэ́в зэ би́л, пли́з? | Можно счёт, пожалуйста? |
| Do I need a prescription? | /duː aɪ ˈniːd ə prɪˈskrɪpʃən/ | ду ай ни́д э прискри́пшн? | Мне нужен рецепт? |
| headache | /ˈhedeɪk/ | хэ́дэйк | головная боль |

## 7. What the validation script checks

- `ruPron` contains only Cyrillic letters, spaces, the
  combining acute, and `? ! , . -`.
- `ipa` starts and ends with `/`.
- Every word with **two or more vowel groups** (a run of
  vowel letters counts as one group, so «уэр», «ноу» are one)
  has exactly one acute accent or one ё.
- No word has more than one stress mark.
- A single-word item is marked.
- A stressed one-syllable word that looks like a function word
  (зэ, ай, ю, из, кэн, ит …) is listed as a **warning**: it is
  fine for *eye* «а́й» or *eat* «и́т», wrong for *I* or *it*.
- The number of `ˈ` and `ˌ` in `ipa` equals the number of
  stress marks in `ruPron`.

The script cannot tell a content word from a function word
in general, so that part is also checked by eye in stage 5.
