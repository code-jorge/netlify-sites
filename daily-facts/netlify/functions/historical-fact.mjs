import Anthropic from "@anthropic-ai/sdk";
import { getStore } from "@netlify/blobs";

export default async () => {
  const client = new Anthropic();
  const store = getStore("quotes");

  const today = new Date();
  const month = today.toLocaleString("en-US", { month: "long" });
  const day = today.getDate();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const message = await client.messages.create({
    model: "claude-haiku-5-5",
    // Haiku 5.5 thinks by default and thinking counts toward max_tokens, so
    // leave headroom and keep effort low for this one-liner.
    max_tokens: 2048,
    output_config: { effort: "low" },
    messages: [
      {
        role: "user",
        content: `Tell me one short, interesting historical fact about something that happened on ${month} ${day}. Reply with just the fact in 1-2 sentences, no preamble.`,
      },
    ],
  });

  if (message.stop_reason === "refusal") {
    return Response.json({ error: "The model declined to answer" }, { status: 502 });
  }
  // A response can start with thinking blocks, so find the text block by type.
  const fact = message.content.find((b) => b.type === "text")?.text?.trim();
  if (!fact) {
    return Response.json({ error: "The model returned no text" }, { status: 502 });
  }

  // Append to the blob for today's date
  const existing = await store.get(key, { type: "json" }).catch(() => null);
  const facts = existing ?? [];
  facts.push(fact);
  await store.setJSON(key, facts);

  return Response.json({ fact });
};

export const config = {
  path: "/api/historical-fact",
};
