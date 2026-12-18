// "Find that drama" — plot-description search, without embeddings.
//
// There is no embeddings API key and no paid service, so this is a
// meaning-ish scorer over data the catalogue already has: synopsis,
// name, tropeTags, moodTags and castNames. It is NOT semantic search
// in the embedding sense, and the UI must never claim it is — results
// are shown with a short, honest "Matched on …" explanation naming
// the actual tropes/moods/keywords that scored, never an unexplained
// percentage.
//
// How it works:
//   1. Tokenise the query, strip stopwords.
//   2. Expand each token through a small trope/synonym map derived
//      from the catalogue's own tropeTags/moodTags (e.g. "pregnant"
//      and "twins" both point at the secret_baby trope; "ceo" and
//      "billionaire" point at billionaire / hidden_billionaire).
//   3. Score each published title: synopsis token matches weigh
//      highest, then trope/mood concept matches, then name matches,
//      then cast matches. A query that IS an actor's name (full or
//      first/last name) matches their titles directly and is labelled
//      "Actor: <name>". A title scores only on evidence actually
//      in its row — nothing is invented.
//   4. Titles with no evidence score 0 and are never surfaced; the
//      caller falls back to the existing keyword search instead.

import type { Title } from "@/generated/prisma/client";

export type PlotSearchTitle = Pick<
  Title,
  "id" | "name" | "synopsis" | "tropeTags" | "moodTags" | "castNames" | "language" | "coverImageUrl" | "episodeCount" | "pacing"
>;

export interface PlotSearchResult {
  title: PlotSearchTitle;
  score: number;
  /** Human-readable, evidence-based explanation, e.g. "Matched on: billionaire, secret baby, 'pregnant' in synopsis". */
  matchedOn: string;
}

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "by", "for", "with", "from",
  "is", "are", "was", "were", "be", "been", "being", "has", "have", "had", "does", "do", "did",
  "i", "you", "he", "she", "it", "they", "we", "my", "his", "her", "their", "our", "your",
  "that", "this", "what", "which", "who", "whom", "whose", "when", "where", "how", "why",
  "there", "here", "then", "than", "too", "very", "just", "about", "into", "after", "before",
  "over", "under", "again", "once", "find", "drama", "show", "series", "watch", "looking",
]);

// Query token -> catalogue trope/mood tags it plausibly means.
// Built from the tropeTags/moodTags actually used in the catalogue
// (see catalogue-import/phase1-titles.json + phase2-titles.json).
// A token maps to tags, never to a title — the match still has to
// come from the title's own tags/synopsis.
const TOKEN_TO_TAGS: Record<string, string[]> = {
  ceo: ["billionaire", "hidden_billionaire", "office_romance"],
  billionaire: ["billionaire", "hidden_billionaire"],
  billionaires: ["billionaire", "hidden_billionaire"],
  rich: ["billionaire", "hidden_billionaire", "heiress"],
  heiress: ["heiress"],
  heir: ["heiress"],
  divorce: ["divorce_revenge", "second_chance_love"],
  divorced: ["divorce_revenge", "second_chance_love"],
  divorces: ["divorce_revenge", "second_chance_love"],
  pregnant: ["secret_baby"],
  pregnancy: ["secret_baby"],
  twins: ["secret_baby"],
  baby: ["secret_baby", "single_mom"],
  secret: ["secret_identity", "secret_baby", "hidden_hero", "hidden_billionaire"],
  secretly: ["secret_identity", "secret_baby", "hidden_hero", "hidden_billionaire"],
  hidden: ["hidden_hero", "hidden_billionaire", "secret_identity"],
  revenge: ["revenge", "divorce_revenge"],
  avenge: ["revenge"],
  rebirth: ["rebirth"],
  reborn: ["rebirth"],
  reborns: ["rebirth"],
  reincarnated: ["rebirth"],
  second: ["second_chance_love"],
  chance: ["second_chance_love"],
  werewolf: ["werewolf"],
  wolf: ["werewolf"],
  alpha: ["werewolf"],
  mafia: ["mafia"],
  gangster: ["mafia"],
  dragon: ["dragon_king"],
  king: ["dragon_king"],
  vampire: ["vampire"],
  mermaid: ["mermaid"],
  fantasy: ["fantasy", "fantasy_romance"],
  magic: ["fantasy", "fantasy_romance"],
  cultivation: ["cultivation"],
  sci: ["sci_fi"],
  scifi: ["sci_fi"],
  "sci-fi": ["sci_fi"],
  mecha: ["mecha"],
  kaiju: ["sci_fi", "mecha"],
  robot: ["sci_fi", "mecha"],
  time: ["time_travel"],
  travel: ["time_travel"],
  travels: ["time_travel"],
  back: ["time_travel", "rebirth"],
  sports: ["sports_underdog"],
  striker: ["sports_underdog"],
  knight: ["sports_underdog"],
  boxing: ["sports_underdog"],
  music: ["music"],
  singer: ["music"],
  superpower: ["superpower"],
  powers: ["superpower"],
  xray: ["superpower"],
  "x-ray": ["superpower"],
  marriage: ["fake_marriage", "arranged_marriage"],
  married: ["fake_marriage", "arranged_marriage"],
  marry: ["fake_marriage", "arranged_marriage"],
  fake: ["fake_marriage"],
  arranged: ["arranged_marriage"],
  forced: ["fake_marriage", "arranged_marriage"],
  office: ["office_romance"],
  boss: ["billionaire", "office_romance"],
  mom: ["single_mom"],
  mother: ["single_mom"],
  single: ["single_mom"],
  christmas: ["christmas"],
  holiday: ["christmas"],
  enemies: ["enemies_to_lovers"],
  enemy: ["enemies_to_lovers"],
  forbidden: ["forbidden_love"],
  triangle: ["love_triangle"],
  thriller: ["thriller", "action_thriller"],
  action: ["action_thriller"],
  dark: ["dark_gritty"],
  academy: ["dark_academia"],
  school: ["dark_academia"],
  heartbreak: ["heartbreak"],
  heartbreaking: ["heartbreak"],
  heartwarming: ["heartwarming"],
  sweet: ["heartwarming", "feel_good"],
  funny: ["comedic"],
  comedy: ["comedic"],
  romantic: ["romance", "fantasy_romance"],
  romance: ["romance", "fantasy_romance"],
  love: ["romance", "second_chance_love", "forbidden_love"],
  longing: ["longing"],
  misses: ["longing"],
  miss: ["longing"],
  family: ["family_drama"],
  duke: ["fantasy_romance"],
  soldier: ["family_drama"],
  broken: ["heartbreak"],
  villainess: ["fantasy_romance", "rebirth"],
  villain: ["fantasy_romance"],
  doomsday: ["sci_fi", "rebirth"],
  apocalypse: ["sci_fi"],
  historical: ["fantasy_romance"],
  ancient: ["fantasy_romance"],
  cursed: ["fantasy_romance"],
  bride: ["fantasy_romance", "fake_marriage"],
  groom: ["fake_marriage"],
  husband: ["fake_marriage", "divorce_revenge"],
  wife: ["divorce_revenge", "secret_baby", "fake_marriage"],
  ex: ["divorce_revenge", "second_chance_love"],
};

const SYNOPSIS_WEIGHT = 3;
const TAG_WEIGHT = 2;
const NAME_WEIGHT = 2;
const CAST_WEIGHT = 1;
// A query that IS an actor's name (full, or first/last name) points
// at their titles directly — a full-name hit is worth more than a
// single cast-token hit, and the explanation names the actor.
const ACTOR_NAME_WEIGHT = 15;

export function tokenizePlotQuery(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function humanizeTag(tag: string): string {
  return tag
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function wordSet(text: string): Set<string> {
  return new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
}

export function scorePlotQuery(query: string, titles: PlotSearchTitle[]): PlotSearchResult[] {
  const tokens = tokenizePlotQuery(query);
  if (tokens.length === 0) return [];

  // Concepts the query points at: each token's mapped tags, plus the
  // raw tokens themselves for synopsis/name/cast matching.
  const wantedTags = new Set<string>();
  for (const token of tokens) {
    for (const tag of TOKEN_TO_TAGS[token] ?? []) wantedTags.add(tag);
  }

  const scored: PlotSearchResult[] = [];
  // A query that IS a title name should find that title first: an
  // exact/near-exact name match gets a large bonus, so searching for
  // "Only Love Can Hurt Like This" returns that title at the top
  // instead of a plot-similar title outranking it on tags alone.
  const queryPhrase = tokens.join(" ");

  for (const title of titles) {
    const synopsisWords = wordSet(title.synopsis ?? "");
    const nameWords = wordSet(title.name);
    const namePhrase = [...nameWords].join(" ");
    const castWords = new Set(title.castNames.flatMap((c) => [...wordSet(c)]));
    const titleTags = [...title.tropeTags, ...title.moodTags];

    let score = 0;
    let exactNameMatch = false;
    if (queryPhrase.length > 0 && (namePhrase.includes(queryPhrase) || queryPhrase.includes(namePhrase))) {
      score += 25;
      exactNameMatch = true;
    }
    // Actor-name match: the query is (or contains) one of this
    // title's cast members' full name, or a first/last name of
    // theirs. Labelled as such in "Matched on" — never silent.
    let actorMatch: string | null = null;
    for (const castName of title.castNames) {
      const phrase = castName.toLowerCase();
      if (
        phrase &&
        (queryPhrase.includes(phrase) ||
          phrase === queryPhrase ||
          (queryPhrase.length >= 3 &&
            (phrase.startsWith(`${queryPhrase} `) || phrase.endsWith(` ${queryPhrase}`))))
      ) {
        actorMatch = castName;
        break;
      }
    }
    if (actorMatch) score += ACTOR_NAME_WEIGHT;
    const matchedTags: string[] = [];
    const matchedKeywords: string[] = [];

    for (const token of tokens) {
      if (synopsisWords.has(token)) {
        score += SYNOPSIS_WEIGHT;
        matchedKeywords.push(token);
      }
      if (nameWords.has(token)) {
        score += NAME_WEIGHT;
        if (!matchedKeywords.includes(token)) matchedKeywords.push(token);
      }
      if (castWords.has(token)) {
        score += CAST_WEIGHT;
      }
    }

    for (const tag of wantedTags) {
      if (titleTags.includes(tag)) {
        score += TAG_WEIGHT;
        matchedTags.push(tag);
      }
    }

    if (score === 0) continue;

    const parts: string[] = [];
    if (exactNameMatch) parts.push("exact title match");
    if (actorMatch) parts.push(`Actor: ${actorMatch}`);
    if (matchedTags.length > 0) parts.push(matchedTags.slice(0, 3).map(humanizeTag).join(", "));
    const synopsisKeywords = matchedKeywords.filter((k) => synopsisWords.has(k)).slice(0, 3);
    if (synopsisKeywords.length > 0) {
      parts.push(`'${synopsisKeywords.join("', '")}' in synopsis`);
    }
    const matchedOn = parts.length > 0 ? `Matched on: ${parts.join("; ")}` : "Matched on: plot description";

    scored.push({ title, score, matchedOn });
  }

  scored.sort((a, b) => b.score - a.score || a.title.name.localeCompare(b.title.name));
  return scored.slice(0, 20);
}
