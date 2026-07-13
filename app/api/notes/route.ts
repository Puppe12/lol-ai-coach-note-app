import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getUserId } from "@/lib/session";
import OpenAI from "openai";
import { CreateNoteSchema } from "@/app/types/schemas/notes";
import { AITagsResponseSchema } from "@/app/types/schemas/ai-prompts";
import { ZodError } from "zod";
import { ObjectId } from "mongodb";

const embeddingModel = process.env.AZURE_OPENAI_EMBEDDINGS!;
const GPTMiniModel = process.env.AZURE_OPENAI_GPT4O_MINI!;
const apiKey = process.env.AZURE_OPENAI_API_KEY!;
const openaiendpoint = process.env.AZURE_OPENAI_ENDPOINT!;
const mongoDB = process.env.MONGODB_DB!;

const ai = new OpenAI({
  apiKey,
  baseURL: `${openaiendpoint}/openai/deployments/${GPTMiniModel}`,
  defaultQuery: { "api-version": "2024-02-15-preview" },
  defaultHeaders: { "api-key": apiKey },
});

const embedClient = new OpenAI({
  apiKey,
  baseURL: `${openaiendpoint}/openai/deployments/${embeddingModel}`,
  defaultQuery: { "api-version": "2024-02-15-preview" },
  defaultHeaders: { "api-key": apiKey },
});

export async function POST(req: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validated = CreateNoteSchema.parse(body);
    const { text, draft, summonerName, structured } = validated;

    // 1) Auto-tag
    const autoTagRes = await ai.chat.completions.create({
      model: GPTMiniModel,
      temperature: 0,
      messages: [
        {
          role: "system",
          content: "Extract short, consistent tags. Output JSON only.",
        },
        {
          role: "user",
          content: `Extract gameplay tags from this note:\n${text}\nDraft:\n${JSON.stringify(
            draft
          )}\nReturn {"tags": [...]}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = autoTagRes.choices[0].message.content ?? "{}";
    const tagJson = JSON.parse(content);

    // Validate AI response
    const validatedTags = AITagsResponseSchema.parse(tagJson);
    const tags = validatedTags.tags;

    // 2) Create embedding from combined content
    const embeddingText = structured
      ? `${structured.matchup || ""} ${structured.positive || ""} ${structured.improvements || ""}`.trim()
      : text;

    const embed = await embedClient.embeddings.create({
      model: embeddingModel,
      input: embeddingText || text,
    });

    const vector = embed.data[0].embedding;

    const client = await clientPromise;
    const db = client.db(mongoDB || "lolcoach");

    const noteDocument: any = {
      text,
      draft,
      summonerName,
      userId,
      ai: {
        tags,
        embedding: vector,
      },
      createdAt: new Date(),
    };

    // Add structured data if provided
    if (structured) {
      noteDocument.structured = structured;
    }

    const result = await db.collection("notes").insertOne(noteDocument);

    return NextResponse.json({ ok: true, id: result.insertedId, tags });
  } catch (err: any) {
    // Handle Zod validation errors
    if (err instanceof ZodError) {
      console.error("Validation error:", err.issues);
      return NextResponse.json(
        {
          error: "Validation failed",
          details: err.issues
            .map((e: any) => `${e.path.join(".")}: ${e.message}`)
            .join(", "),
          issues: err.issues,
        },
        { status: 400 }
      );
    }

    console.error("Failed saving note:", err);
    return NextResponse.json(
      { error: err.message || "unknown" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const client = await clientPromise;
    const db = client.db(mongoDB || "lolcoach");

    // Filter notes by userId
    const result = await db
      .collection("notes")
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ ok: true, notes: result });
  } catch (err: any) {
    console.error("Failed fetching notes:", err);
    return NextResponse.json(
      { error: err.message || "unknown" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    const { noteId } = await req.json();
    const client = await clientPromise;
    const db = client.db(mongoDB || "lolcoach");
    const result = await db
      .collection("notes")
      .deleteOne({ _id: new ObjectId(noteId), userId });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Failed deleting note:", err);
    return NextResponse.json(
      { error: err.message || "unknown" },
      { status: 500 }
    );
  }
}
