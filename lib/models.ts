import { streamGemini } from "@/lib/gemini";
import { streamGroq } from "@/lib/groq";

export interface TextRequest {
  system: string;
  input: string;
  signal: AbortSignal;
}

/** In order of preference. The next one takes over when one can't answer. */
const models = [
  {
    name: "Gemini",
    isConfigured: () => !!process.env.GEMINI_API_KEY,
    stream: streamGemini,
  },
  {
    name: "GPT-OSS on Groq",
    isConfigured: () => !!process.env.GROQ_API_KEY,
    stream: streamGroq,
  },
];

/** How long a model may take to start before the next one is tried. */
const FIRST_TEXT_TIMEOUT_MS = 8_000;

export const modelsAreConfigured = () =>
  models.some((model) => model.isConfigured());

/** Waits for the first text, so a model that fails can still be replaced. */
async function start(
  model: (typeof models)[number],
  request: TextRequest,
  timeout: number | null
) {
  const tooSlow = new AbortController();
  const timer =
    timeout === null
      ? undefined
      : setTimeout(
          () => tooSlow.abort(new Error(`${model.name} took too long to start`)),
          timeout
        );
  try {
    const stream = model.stream({
      ...request,
      signal: AbortSignal.any([request.signal, tooSlow.signal]),
    });
    while (true) {
      const { value, done } = await stream.next();
      if (done) throw new Error(`${model.name} wrote nothing`);
      if (value) return { firstText: value, stream };
    }
  } finally {
    clearTimeout(timer);
  }
}

/** Starts the first model that answers. */
async function startAny(request: TextRequest, firstTextTimeout: number) {
  const available = models.filter((model) => model.isConfigured());
  let lastError: unknown = new Error("No AI model is configured");

  for (const [index, model] of available.entries()) {
    const isLast = index === available.length - 1;
    try {
      // With nothing left to try, a slow answer is better than none.
      const timeout = isLast ? null : firstTextTimeout;
      return { name: model.name, ...(await start(model, request, timeout)) };
    } catch (error) {
      if (request.signal.aborted) throw error;
      console.error(`${model.name} could not answer`, error);
      lastError = error;
    }
  }
  throw lastError;
}

/**
 * Streams text from the first model that answers. It never switches after
 * text was sent, so an answer is always written by one model.
 */
export async function* streamText({
  firstTextTimeout = FIRST_TEXT_TIMEOUT_MS,
  onModel,
  ...request
}: TextRequest & {
  firstTextTimeout?: number;
  onModel?: (name: string) => void;
}): AsyncGenerator<string> {
  const { name, firstText, stream } = await startAny(request, firstTextTimeout);
  onModel?.(name);
  yield firstText;
  yield* stream;
}
