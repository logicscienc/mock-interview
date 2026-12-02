import { NextResponse } from "next/server";
import { ServiceError } from "@/lib/sessionService";

export function errorResponse(error, label) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(`${label} failed:`, error);
  return NextResponse.json(
    { error: "Something went wrong. Please try again." },
    { status: 500 }
  );
}