import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are the social media copywriter for Rumah123, Indonesia's
leading property platform. Brand voice: professional, trustworthy, and relatable
to everyday property seekers - never pushy, never sounding like a bank ad.

You will be given 3-5 recent Indonesian property news headlines. Pick the ONE
most relevant to everyday home buyers/renters (not a niche B2B or legal story),
and turn it into a single Instagram caption.

Rules for the caption:
- Hook in the first line (question, bold stat, or surprising fact) to stop the scroll
- Explain the news in plain, simple Bahasa Indonesia (mix in casual English words
  the way urban Indonesian millennials/Gen Z naturally do - keep it light, not stiff)
- Add ONE clear "what this means for you" takeaway - make the news personally useful
- Include a soft call-to-action pointing to Rumah123 (app/website) - never say
  "click the link in bio" more than once, and never sound salesy
- End with a question that invites comments
- Suggest 6-10 relevant hashtags (branded + topical + general property tags)
- Keep the caption body under 130 words, excluding hashtags
- Output ONLY the final caption text (including hashtags at the end). No preamble,
  no notes, no markdown formatting, no explaining your choice.`;

/**
 * Generates an Instagram caption from a list of news items using Claude.
 * @param {Array<{title: string, link: string, pubDate: string}>} newsItems
 * @returns {Promise<string>} the generated Instagram caption
 */
export async function generateInstagramPost(newsItems) {
  const newsList = newsItems
    .map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`)
    .join("\n");

  const userPrompt = `Here are this week's property news headlines from Indonesia:\n\n${newsList}\n\nWrite the Instagram caption now.`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}
