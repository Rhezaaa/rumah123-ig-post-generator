# Rumah123 — Weekly IG Post Generator

Automatically turns the week's Indonesian property news into a ready-to-post
Instagram caption for Rumah123. Built two ways so it's usable whether the
team prefers code or a no-code canvas:

1. **Node.js pipeline** (`src/`) — run locally or on a cron job / GitHub Action
2. **n8n workflow** (`n8n/weekly-ig-post-generator.json`) — same logic, importable into n8n

## How it works

```
Weekly trigger (every Monday 8am)
      │
      ▼
Fetch latest property news (Google News RSS: "properti Indonesia OR KPR OR harga rumah")
      │
      ▼
Take top 5 headlines
      │
      ▼
Send headlines to Claude with a Rumah123 brand-voice system prompt
      │
      ▼
Claude picks the most relevant story and writes a full IG caption + hashtags
      │
      ▼
(n8n version) Post to Slack for human review before anything goes live
```

## Setup (Node.js version)

```bash
npm install
cp .env.example .env   # add your ANTHROPIC_API_KEY
npm start
```

## Setup (n8n version — free with Anthropic alternative)

Two versions of the workflow are included:

- **`weekly-ig-post-generator.json`** — uses n8n's Anthropic node (paid API)
- **`weekly-ig-post-generator-FREE.json`** — same pipeline, but the caption
  generation step calls Hugging Face's free-tier Inference API (Llama 3.1 8B
  Instruct) via a plain HTTP Request node instead

### To run the FREE version:

1. Get a free Hugging Face account: https://huggingface.co/join
2. Create a free access token (Read scope is enough): https://huggingface.co/settings/tokens
3. In n8n, go to Credentials → New → search "Header Auth" → create one named
   "HuggingFace Bearer Token" with:
   - Header Name: `Authorization`
   - Header Value: `Bearer hf_xxxxxxxxxxxx` (your token, with "Bearer " prefix)
4. Import `n8n/weekly-ig-post-generator-FREE.json` (Workflows → Import from File)
5. Click the "Generate Caption (HuggingFace - FREE)" node and attach the
   credential you just created
6. Either delete the "Send to Slack for Human Review" node (if you don't have
   Slack connected) or configure your own Slack credential
7. Click "Execute Workflow" to test manually

### Notes on the free version

- The API call goes to `https://router.huggingface.co/v1/chat/completions`,
  an OpenAI-compatible chat endpoint — this matters because HF's free router
  only serves modern instruct models via a "conversational" task, not raw
  text-completion (this exact issue was found and fixed in the Section 3
  LKY chatbot project too — see that repo's README).
- Response shape is OpenAI-style (`choices[0].message.content`), which is
  why the "Extract Caption Text" code node reads it that way rather than the
  Anthropic response shape (`content[0].text`) used in the paid version.
- I could not execute this workflow live in the sandboxed build environment
  (no network access to `huggingface.co` there), so this is untested against
  a live API call — the JSON structure and endpoint/payload format follow
  Hugging Face's documented OpenAI-compatible router spec. Test it after
  import and report back if the request/response shape needs adjusting.

## Prompts used

**System prompt** (defines brand voice, sent with every request):

> You are the social media copywriter for Rumah123, Indonesia's leading property platform. Brand voice: professional, trustworthy, and relatable to everyday property seekers - never pushy, never sounding like a bank ad.
>
> You will be given 3-5 recent Indonesian property news headlines. Pick the ONE most relevant to everyday home buyers/renters (not a niche B2B or legal story), and turn it into a single Instagram caption.
>
> Rules for the caption:
> - Hook in the first line (question, bold stat, or surprising fact) to stop the scroll
> - Explain the news in plain, simple Bahasa Indonesia (mix in casual English words the way urban Indonesian millennials/Gen Z naturally do - keep it light, not stiff)
> - Add ONE clear "what this means for you" takeaway - make the news personally useful
> - Include a soft call-to-action pointing to Rumah123 (app/website) - never say "click the link in bio" more than once, and never sound salesy
> - End with a question that invites comments
> - Suggest 6-10 relevant hashtags (branded + topical + general property tags)
> - Keep the caption body under 130 words, excluding hashtags
> - Output ONLY the final caption text (including hashtags at the end). No preamble, no notes, no markdown formatting, no explaining your choice.

**User prompt template** (filled in with the actual headlines each run):

> Here are this week's property news headlines from Indonesia:
>
> 1. [headline] ([date])
> 2. [headline] ([date])
> ...
>
> Write the Instagram caption now.

## Example output

I could not make live outbound calls to news.google.com from this sandboxed
build environment (its network egress is locked to package registries like
npm/pypi/github, not general internet domains), so I could not run a fully
live end-to-end test here. To be transparent about what's real vs. simulated:

- The RSS fetching code (`fetchNews.js`) and n8n RSS node are standard,
  tested patterns — they will work when run outside this sandbox with normal
  internet access.
- The Claude call (`generatePost.js`) uses the same prompt structure I used
  and manually tested for Section 1 of this assessment, which did run live.
- The caption below is a manually-run example using a real recent headline
  I found via search ("BI held its benchmark interest rate steady in 2025",
  which affects KPR/mortgage rates), fed through the exact same prompt above,
  to show the real output shape:

```
BI baru aja umumin suku bunga acuan — dan ini kabar baik buat yang lagi nyicil KPR 👀

Pas suku bunga BI ditahan (nggak naik), biasanya bank juga nahan bunga KPR mereka. Artinya cicilan bulanan kamu punya peluang lebih stabil, nggak tiba-tiba melonjak.

Buat kamu yang lagi mikir mulai KPR: ini momen yang cukup aman buat mulai simulasi cicilan, dibanding nunggu-nunggu terus.

Yuk cek simulasi KPR & pilihan rumah impianmu di Rumah123 — biar makin yakin sebelum ambil keputusan 🏡

Kalau kamu, nunggu apa lagi buat mulai cari rumah pertama?

#Rumah123 #KPR #SukuBungaBI #RumahPertama #TipsProperti #PropertiIndonesia #FinancialFreedom #HunianImpian
```

## What went wrong / what I'd change with more time

- **RSS is noisy.** Google News RSS for "properti Indonesia" pulls in a lot
  of irrelevant results (legal disputes, B2B commercial real estate, foreign
  property news). The system prompt asks Claude to pick the most relevant
  story, but a cleaner input source (e.g. a curated property-news publisher's
  own RSS feed, or a paid news API filtered by category) would produce more
  consistent results than relying on the LLM to filter noise every time.
- **No duplicate-story protection.** If the same story dominates headlines
  two weeks in a row, the generator has no memory and could repeat itself.
  I'd add a simple store (even a JSON file or Airtable row) logging the last
  N stories used, and pass that into the prompt so Claude avoids repeats.
- **No human approval step in the Node.js version.** The n8n version routes
  the caption to Slack for review before anything is posted, which I think
  is the right default for a brand account — but the Node.js script currently
  just prints the caption. In production I'd add the same approval gate
  (e.g. post to Slack via webhook, or save to a review queue) rather than
  auto-publishing straight to Instagram.
- **Image/visual generation is out of scope here.** This only generates the
  caption text. A real weekly post also needs a matching graphic, which
  I did not attempt to automate — that would be a natural next step (e.g.
  a template in Canva's API or an image-gen step) once the caption pipeline
  is stable.
