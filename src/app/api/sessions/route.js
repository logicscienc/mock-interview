import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSessionSchema } from "@/lib/validation";
import { getQuestionProvider } from "@/lib/questions";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }
  const { topics, difficulty, questionCount } = parsed.data;

  try {
    const questions = await getQuestionProvider().getQuestions({
      topics,
      difficulty,
      count: questionCount,
    });

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "No questions found for the selected topics." },
        { status: 404 }
      );
    }

    // Questions are copied into the session so old reports never change.
    const session = await prisma.interviewSession.create({
      data: {
        topics,
        difficulty,
        questionCount: questions.length,
        questions: {
          create: questions.map((q, index) => ({
            orderIndex: index,
            text: q.text,
            category: q.category,
            difficulty: q.difficulty,
            topic: q.topic,
          })),
        },
      },
    });

    return NextResponse.json({ sessionId: session.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/sessions failed:", error);
    return NextResponse.json(
      { error: "Could not create the interview. Please try again." },
      { status: 500 }
    );
  }
}