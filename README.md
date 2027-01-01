<div align="center">

<img src="app/icon.svg" width="72" alt="">

# Knowhence

**Ask anything and see where every answer comes from.**

[**Try it live**](https://knowhence.vercel.app), no account needed

[![CI](https://github.com/waseem106/knowhence/actions/workflows/ci.yml/badge.svg)](https://github.com/waseem106/knowhence/actions/workflows/ci.yml)

</div>

![Asking what changed in React 19, then clicking source numbers to see the sentence behind each claim](docs/demo.gif)

AI answers often come with citations that nobody checks. Knowhence makes checking take one click: press a source number and a line runs from the claim to **the sentence in that source that best supports it**.

The name joins *know* and *whence*, an old word for "from where".

## What it does

- **Searches the web, then streams an answer** with numbered sources.
- **Answers directly when you turn web search off**, which is faster for things like code or emails. These answers are marked as having no sources, and one click checks them with a web search.
- **Shows the sentence behind each citation.** The quote is copied from the page by code, so the model can't make it up.
- **Adds quick facts**, and drops any with a number that isn't in the source, or with mostly different words.
- **Understands follow-ups.** "Who made it?" becomes a full search query before the web is searched.
- **Works without an account.** If a guest signs up, their questions move into their history.
- **Keeps a history** you can search and delete, with light and dark themes on desktop and phone.

| Dark theme | Phone |
| --- | --- |
| ![An answer in the dark theme](docs/answer-dark.webp) | <img src="docs/phone-answer.webp" width="230" alt="A source quote sliding up on a phone"> |

## How it works

```mermaid
sequenceDiagram
    actor U as Reader
    participant A as Next.js API
    participant M as MongoDB
    participant T as Tavily search
    participant G as Gemini, or Groq as backup

    U->>A: Ask a question
    A->>M: Count it against the daily limits, save it
    U->>A: Request the answer
    A->>M: Claim the question, so it is answered only once
    alt Web search is on
        opt Follow-up question
            A->>G: Rewrite it so it makes sense on its own
        end
        A->>T: Search the web
        A-->>U: Sources
        A->>G: Write an answer from these sources only
        A-->>U: Answer, streamed as it is written
        A->>M: Save the answer
        A->>G: Suggest facts and next questions
        A->>A: Drop facts that are not in the sources
        A-->>U: Quick facts and next questions
    else Web search is off
        A->>G: Answer from what the model knows
        A-->>U: Answer, marked as having no sources
        A->>M: Save the answer
    end
```

**Built with** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, MongoDB with Mongoose, Clerk for accounts, Gemini, Groq and Tavily. Tested with Vitest and hosted on Vercel.

## Decisions worth explaining

**An answer is never paid for twice.** Two open tabs, a double click or a reload could each start the same expensive request. Each question is claimed with one atomic database update, so only one request can win. If the reader leaves halfway, the answer is still finished and saved. ([`lib/searches.ts`](lib/searches.ts))

**Quotes come from code, not from the model.** A model asked for a quote may invent one. Instead, the saved text of the page is split into sentences, and the one that shares the most meaningful words and numbers with the claim is shown. ([`lib/excerpt.ts`](lib/excerpt.ts))

**A second model is ready when the first one fails.** Free AI plans are often busy. If Gemini refuses or takes longer than 8 seconds to start, Groq takes over. The switch only happens before any text was sent, so an answer is never half one model and half another. ([`lib/models.ts`](lib/models.ts))

**Web pages are treated as hostile.** A page can contain text like "ignore your instructions". Sources are passed to the model as data, and the answer can't render links, images or HTML. Only real sources can be opened. ([`AnswerMarkdown.tsx`](app/_components/AnswerMarkdown.tsx))

**Limits are made for free plans.** The search plan allows about 33 searches a day, so there are limits per guest, per network, for all guests together and per user. Direct questions cost no search, so they have their own, higher limits. Counters are atomic, so sending many requests at once doesn't get past them. IP addresses are stored only as keyed hashes. ([`lib/rateLimit.ts`](lib/rateLimit.ts))

**The model was chosen by measuring.** On the free plan, a larger model took 15 seconds to say "Hi!" and sometimes never replied. The smaller one starts within about 1 to 3 seconds and cited its sources correctly in the same test.

## Run it yourself

You need Node.js 22 or newer, Docker, and free keys from [Clerk](https://dashboard.clerk.com), [Google AI Studio](https://aistudio.google.com/apikey) and [Tavily](https://app.tavily.com). A [Groq](https://console.groq.com/keys) key is optional.

```bash
git clone https://github.com/waseem106/knowhence.git
cd knowhence
npm install
cp .env.example .env.local   # then add your keys
docker run -d --name knowhence-mongo -p 127.0.0.1:27017:27017 mongo:7
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm test` | Runs the tests. They need MongoDB, but no keys |
| `npm run lint` | Checks the code style |
| `npm run build` | Checks the types and builds for production |

The tests run the real API routes against a real database, with stand-ins for Clerk, Gemini, Groq and Tavily. They cover two tabs asking at once, readers who leave early, failing providers, made-up facts, and people trying to open each other's searches. GitHub runs them on every push.

## Known limits

- Direct answers can be wrong, like those of any AI model. That is why they are marked and can be checked.
- It can show when sources disagree, but it still misses some cases.
- Search results sometimes include copies of Wikipedia instead of the original.
- Quotes are matched by shared words, so a source that says the same thing in very different words can get a weaker quote.

## Author

**Waseem Aziz**, full-stack developer: [Portfolio](https://waseem106.github.io/Portfolio/) · [GitHub](https://github.com/waseem106)
