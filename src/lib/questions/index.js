import { mockQuestionProvider } from "./mockProvider";

// The rest of the app only calls this function.
// To use a real MargdarshakAI provider later, add it here.
export function getQuestionProvider() {
  const which = process.env.QUESTION_PROVIDER || "mock";

  switch (which) {
    case "mock":
    default:
      return mockQuestionProvider;
  }
}