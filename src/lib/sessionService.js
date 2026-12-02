import { prisma } from "@/lib/db";

export class ServiceError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function getActiveQuestion(sessionId, questionId) {
  const question = await prisma.sessionQuestion.findFirst({
    where: { id: questionId, sessionId },
    include: { session: true },
  });

  if (!question) {
    throw new ServiceError("Question not found in this session", 404);
  }
  if (question.session.status !== "IN_PROGRESS") {
    throw new ServiceError("This interview has already ended", 409);
  }
  return question;
}

// currentIndex only ever moves forward
async function moveForward(sessionId, orderIndex) {
  await prisma.interviewSession.updateMany({
    where: { id: sessionId, currentIndex: { lte: orderIndex } },
    data: { currentIndex: orderIndex + 1 },
  });
}

export async function saveAnswer(sessionId, questionId, transcript) {
  const question = await getActiveQuestion(sessionId, questionId);

  // Duplicate request: first answer wins, nothing is overwritten
  if (question.status !== "PENDING") return { alreadySaved: true };

  try {
    await prisma.$transaction([
      prisma.answer.create({
        data: { sessionQuestionId: questionId, transcript },
      }),
      prisma.sessionQuestion.update({
        where: { id: questionId },
        data: { status: "ANSWERED" },
      }),
    ]);
  } catch (error) {
    // Two requests arrived at the same time: the database unique rule caught it
    if (error.code === "P2002") return { alreadySaved: true };
    throw error;
  }

  await moveForward(sessionId, question.orderIndex);
  return { alreadySaved: false };
}

export async function skipQuestion(sessionId, questionId) {
  const question = await getActiveQuestion(sessionId, questionId);

  if (question.status !== "PENDING") return { alreadyDone: true };

  await prisma.sessionQuestion.updateMany({
    where: { id: questionId, status: "PENDING" },
    data: { status: "SKIPPED" },
  });
  await moveForward(sessionId, question.orderIndex);
  return { alreadyDone: false };
}

// Ending marks unanswered questions as skipped and
// hands the session over to evaluation (built in a later step)
export async function endSession(sessionId) {
  const session = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) throw new ServiceError("Session not found", 404);
  if (session.status !== "IN_PROGRESS") return { alreadyEnded: true };

  await prisma.$transaction([
    prisma.sessionQuestion.updateMany({
      where: { sessionId, status: "PENDING" },
      data: { status: "SKIPPED" },
    }),
    prisma.interviewSession.update({
      where: { id: sessionId },
      data: { status: "EVALUATING" },
    }),
  ]);
  return { alreadyEnded: false };
}