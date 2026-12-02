import { z } from "zod";

export const createSessionSchema = z.object({
  topics: z
    .array(z.string().trim().min(1).max(50))
    .min(1, "Select at least one topic")
    .max(10),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  questionCount: z.number().int().min(1).max(15).default(5),
});



export const answerSchema = z.object({
  questionId: z.string().min(1),
  transcript: z.string().trim().min(1, "Answer is empty").max(5000),
});

export const skipSchema = z.object({
  questionId: z.string().min(1),
});