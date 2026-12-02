import { MOCK_QUESTIONS } from "./mockQuestions";

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const mockQuestionProvider = {
  name: "mock",

  // Topics the setup page can show
  async getAvailableTopics() {
    return [...new Set(MOCK_QUESTIONS.map((q) => q.topic))];
  },

  // Returns up to `count` questions for the chosen topics.
  // Prefers the chosen difficulty, then fills with other difficulties.
  async getQuestions({ topics, difficulty, count }) {
    const wanted = topics.map((t) => t.toLowerCase());
    const inTopics = MOCK_QUESTIONS.filter((q) =>
      wanted.includes(q.topic.toLowerCase())
    );

    const preferred = difficulty
      ? inTopics.filter((q) => q.difficulty === difficulty)
      : inTopics;
    const rest = difficulty
      ? inTopics.filter((q) => q.difficulty !== difficulty)
      : [];

    return [...shuffle(preferred), ...shuffle(rest)].slice(0, count);
  },
};