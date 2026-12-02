import { NextResponse } from "next/server";
import { getQuestionProvider } from "@/lib/questions";

export async function GET() {
  try {
    const topics = await getQuestionProvider().getAvailableTopics();
    return NextResponse.json({ topics });
  } catch (error) {
    console.error("GET /api/topics failed:", error);
    return NextResponse.json(
      { error: "Could not load topics. Please try again." },
      { status: 500 }
    );
  }
}