import type { GameQuestion, LoadedQuiz } from "./types";

/** Host password of every demo quiz. */
export const DEMO_HOST_PASSWORD = "host-demo";

const question = (text: string, answers: string[], solution: number): GameQuestion => ({
  question: text,
  answers,
  solution,
  time: 15,
  cooldown: 3,
});

/** Quizzes of the static demo. The Bitcoin one is also seeded in the database. */
export const DEMO_QUIZZES: LoadedQuiz[] = [
  {
    id: 1,
    subject: "Bitcoin basics",
    password: DEMO_HOST_PASSWORD,
    questions: [
      question("Who published the Bitcoin white paper?", ["Hal Finney", "Satoshi Nakamoto", "Adam Back", "Nick Szabo"], 1),
      question("In which year was the white paper published?", ["2005", "2008", "2010", "2012"], 1),
      question("How many satoshis are in one bitcoin?", ["1 thousand", "1 million", "100 million", "21 million"], 2),
      question("How often is a block found, on average?", ["Every second", "Every minute", "Every 10 minutes", "Every hour"], 2),
      question("What happens at a halving?", ["Fees are cut in half", "The block reward is cut in half", "The supply doubles", "Blocks get smaller"], 1),
    ],
  },
  {
    id: 2,
    subject: "Lightning Network",
    password: DEMO_HOST_PASSWORD,
    questions: [
      question("What is Lightning mainly used for?", ["Mining blocks", "Fast, small payments", "Storing files", "Voting"], 1),
      question("What do two nodes open to pay each other?", ["A channel", "A shard", "A pool", "A fork"], 0),
      question("What does a BOLT11 invoice on mainnet start with?", ["xpub", "bc1", "lnbc", "0x"], 2),
      question("Which LNbits key can receive but never spend?", ["The admin key", "The invoice key", "The seed", "The node key"], 1),
    ],
  },
  {
    id: 3,
    subject: "Keep your coins safe",
    password: DEMO_HOST_PASSWORD,
    questions: [
      question("Who should know your seed phrase?", ["The support team", "Your exchange", "Nobody but you", "The miners"], 2),
      question("What does a hardware wallet keep offline?", ["Private keys", "The blockchain", "Addresses", "The mempool"], 0),
      question("Is a confirmed bitcoin payment reversible by a bank?", ["Yes, for 30 days", "Yes, for a fee", "Only on Sundays", "No"], 3),
      question("What is safest to share to get paid?", ["Your PIN", "Your private key", "A receive address", "Your seed phrase"], 2),
    ],
  },
];
