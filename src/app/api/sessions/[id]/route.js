import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request, { params }) {
  const { id } = await params;

  try {
    const session = await prisma.interviewSession.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
          include: { answer: true },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    return NextResponse.json({ session });
  } catch (error) {
    console.error("GET /api/sessions/[id] failed:", error);
    return NextResponse.json(
      { error: "Could not load the session. Please try again." },
      { status: 500 }
    );
  }
}