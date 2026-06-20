import { NextResponse } from "next/server";
import { extractFollowUpPlan } from "@/lib/extractor";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { note?: string };
    const note = body.note?.trim();

    if (!note || note.length < 20) {
      return NextResponse.json(
        { error: "Please provide a visit note (at least 20 characters)." },
        { status: 400 }
      );
    }

    const plan = await extractFollowUpPlan(note);
    return NextResponse.json(plan);
  } catch {
    return NextResponse.json({ error: "Failed to extract follow-up plan." }, { status: 500 });
  }
}
