export type Choice = { id: string; label: string };
export type Question = { id: string; prompt: string; choices: Choice[]; answer: string; note: string };

export const QUESTIONS: Question[] = [
  {
    id: "satoshi",
    prompt: "What is a satoshi?",
    choices: [
      { id: "a", label: "The smallest unit of bitcoin" },
      { id: "b", label: "A marketplace" },
      { id: "c", label: "A network relay" },
      { id: "d", label: "A block every ten minutes" },
    ],
    answer: "a",
    note: "One bitcoin is one hundred million satoshis.",
  },
  {
    id: "units",
    prompt: "How many satoshis are in a bitcoin?",
    choices: [
      { id: "a", label: "One thousand" },
      { id: "b", label: "One hundred million" },
      { id: "c", label: "Twenty-one million" },
      { id: "d", label: "Two hundred ten thousand" },
    ],
    answer: "b",
    note: "21 million is the supply cap of bitcoin, not the number of sats.",
  },
  {
    id: "lightning",
    prompt: "What is Lightning mainly for?",
    choices: [
      { id: "a", label: "Mining more blocks" },
      { id: "b", label: "Paying fast, off the main chain" },
      { id: "c", label: "Replacing a private key" },
      { id: "d", label: "Storing photos" },
    ],
    answer: "b",
    note: "Lightning settles small payments without waiting for a block.",
  },
  {
    id: "invoice",
    prompt: "What does a Lightning invoice look like?",
    choices: [
      { id: "a", label: "An IBAN" },
      { id: "b", label: "A card number" },
      { id: "c", label: "A text starting with lnbc, or its QR code" },
      { id: "d", label: "An email address" },
    ],
    answer: "c",
    note: "The QR code saves you from copying the invoice by hand.",
  },
  {
    id: "secret",
    prompt: "What should you never paste into a quiz?",
    choices: [
      { id: "a", label: "A nickname" },
      { id: "b", label: "A seed or a private key" },
      { id: "c", label: "A room code" },
      { id: "d", label: "A receive address" },
    ],
    answer: "b",
    note: "The seed spends the funds. It is not for sharing.",
  },
  {
    id: "keys",
    prompt: "Which LNbits key can receive but never spend?",
    choices: [
      { id: "a", label: "The invoice key" },
      { id: "b", label: "The admin key" },
      { id: "c", label: "The seed phrase" },
      { id: "d", label: "The room code" },
    ],
    answer: "a",
    note: "Give apps the invoice key. The admin key can empty the wallet.",
  },
  {
    id: "timer",
    prompt: "Why answer quickly in this quiz?",
    choices: [
      { id: "a", label: "To close the browser" },
      { id: "b", label: "To mine a block" },
      { id: "c", label: "A fast answer earns more sats" },
      { id: "d", label: "To hide the question" },
    ],
    answer: "c",
    note: "Right answers in a row multiply that bonus.",
  },
  {
    id: "supply",
    prompt: "How many bitcoins can ever exist?",
    choices: [
      { id: "a", label: "One million" },
      { id: "b", label: "Just under 21 million" },
      { id: "c", label: "One hundred million" },
      { id: "d", label: "There is no limit" },
    ],
    answer: "b",
    note: "The block reward halves about every four years until it reaches zero.",
  },
];

export const RANKS = [
  { name: "Curious", min: 0 },
  { name: "Courier", min: 120 },
  { name: "Scout", min: 320 },
  { name: "Keeper", min: 640 },
  { name: "Oracle", min: 1100 },
];

export type Profile = {
  name: string;
  xp: number;
  rounds: number;
  perfects: number;
  bestCombo: number;
  pot: number;
  streak: number;
  lastDay: string | null;
  badges: string[];
};

export const BADGE_COPY: Record<string, string> = {
  first: "First round",
  combo: "Combo of three",
  clean: "Clean sheet",
  return: "Back again",
  pot: "Pot opened",
};

export function blankProfile(name = ""): Profile {
  return { name, xp: 0, rounds: 0, perfects: 0, bestCombo: 0, pot: 0, streak: 1, lastDay: null, badges: [] };
}

export function rankOf(xp: number) {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (xp >= rank.min) index = i;
  });
  const current = RANKS[index];
  const next = RANKS[index + 1] || null;
  const ceil = next ? next.min : current.min + 400;
  const ratio = Math.min(1, (xp - current.min) / (ceil - current.min));
  return { current, next, ratio, remain: next ? next.min - xp : 0 };
}

export function scoreHit(secondsLeft: number, combo: number) {
  const speed = Math.max(1, secondsLeft);
  return Math.round((8 + speed) * (1 + combo * 0.25));
}

export function settleRound(profile: Profile, gained: number, correct: number, combo: number) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const streak = profile.lastDay === today ? profile.streak : profile.lastDay === yesterday ? profile.streak + 1 : 1;
  const next: Profile = {
    ...profile,
    xp: profile.xp + gained,
    rounds: profile.rounds + 1,
    perfects: profile.perfects + (correct === QUESTIONS.length ? 1 : 0),
    bestCombo: Math.max(profile.bestCombo, combo),
    pot: profile.pot + gained,
    streak,
    lastDay: today,
    badges: [...profile.badges],
  };
  const unlock = (id: string, ok: boolean) => {
    if (ok && !next.badges.includes(id)) next.badges.push(id);
  };
  unlock("first", next.rounds >= 1);
  unlock("combo", next.bestCombo >= 3);
  unlock("clean", correct === QUESTIONS.length);
  unlock("return", next.streak >= 2);
  unlock("pot", next.pot >= 200);
  const fresh = next.badges.filter((id) => !profile.badges.includes(id));
  return { profile: next, fresh, gained };
}
