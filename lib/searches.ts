import mongoose from "mongoose";
import { getVisitor, ownerOf, type Visitor } from "@/lib/visitor";
import {
  type AnswerMode,
  type Insights,
  SearchInput,
  type SearchInputSchemaI,
  type Turn,
} from "@/model/SearchInput";

const MAX_ATTEMPTS = 3;
const MAX_TURNS = 20;
const HISTORY_PAGE_SIZE = 20;
/** Longer than a request can run, so only abandoned work is picked up again. */
const CLAIM_EXPIRES_MS = 90_000;

/** Returns a search only if it belongs to this visitor, otherwise null. */
export async function getOwnSearch(id: string, visitor: Visitor) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;

  const search = await SearchInput.findOne({ _id: id, ...ownerOf(visitor) });
  if (search && search.turns.length === 0) {
    // Searches saved before answers existed only have a title.
    return SearchInput.findOneAndUpdate(
      { _id: id, "turns.0": { $exists: false } },
      { $set: { turns: [{ question: search.searchInput }] } },
      { returnDocument: "after" }
    ).then((updated) => updated ?? SearchInput.findById(id));
  }
  return search;
}

export type Claim =
  | { status: "claimed"; turn: Turn; previousTurns: Turn[] }
  | { status: "answered"; turn: Turn }
  | { status: "busy" | "failed" };

/**
 * Reserves the unanswered turn of a search for this request. The check and the
 * update are one database operation, so two requests can't both win.
 */
export async function claimUnansweredTurn(
  searchId: mongoose.Types.ObjectId
): Promise<Claim> {
  const now = new Date();
  const claimed = await SearchInput.findOneAndUpdate(
    {
      _id: searchId,
      turns: {
        $elemMatch: {
          answer: null,
          attempts: { $lt: MAX_ATTEMPTS },
          $or: [
            { startedAt: null },
            { startedAt: { $lt: new Date(now.getTime() - CLAIM_EXPIRES_MS) } },
          ],
        },
      },
    },
    { $set: { "turns.$.startedAt": now }, $inc: { "turns.$.attempts": 1 } },
    { returnDocument: "after" }
  );
  const turn = claimed?.turns.at(-1);
  if (claimed && turn) {
    return { status: "claimed", turn, previousTurns: claimed.turns.slice(0, -1) };
  }

  const last = (await SearchInput.findById(searchId))?.turns.at(-1);
  if (last?.answer) return { status: "answered", turn: last };
  return { status: last?.startedAt ? "busy" : "failed" };
}

export async function saveAnswer(
  searchId: mongoose.Types.ObjectId,
  turnId: mongoose.Types.ObjectId,
  { answer, sources, model }: Pick<Turn, "sources" | "model"> & { answer: string }
) {
  await SearchInput.updateOne(
    { _id: searchId, "turns._id": turnId },
    {
      $set: {
        "turns.$.answer": answer,
        "turns.$.sources": sources,
        "turns.$.model": model,
      },
      $unset: { "turns.$.startedAt": 1 },
    }
  );
}

export async function saveInsights(
  searchId: mongoose.Types.ObjectId,
  turnId: mongoose.Types.ObjectId,
  insights: Insights
) {
  await SearchInput.updateOne(
    { _id: searchId, "turns._id": turnId },
    { $set: { "turns.$.insights": insights } }
  );
}

/** Lets the user try again after a failed answer. */
export async function releaseTurn(
  searchId: mongoose.Types.ObjectId,
  turnId: mongoose.Types.ObjectId
) {
  await SearchInput.updateOne(
    { _id: searchId, "turns._id": turnId },
    { $unset: { "turns.$.startedAt": 1 } }
  );
}

export function canAddTurn(search: Pick<SearchInputSchemaI, "turns">) {
  return search.turns.length < MAX_TURNS && !!search.turns.at(-1)?.answer;
}

/**
 * Adds a follow-up question. Returns null while the last question has no
 * answer yet, or when the search has reached its limit.
 */
export async function addTurn(
  searchId: mongoose.Types.ObjectId,
  question: string,
  mode: AnswerMode
): Promise<Turn | null> {
  const search = await SearchInput.findOneAndUpdate(
    {
      _id: searchId,
      [`turns.${MAX_TURNS - 1}`]: { $exists: false },
      turns: { $not: { $elemMatch: { answer: null } } },
    },
    { $push: { turns: { question, mode } } },
    { returnDocument: "after" }
  );
  return search?.turns.at(-1) ?? null;
}

/** Text that matches itself in a pattern, whatever signs it contains. */
const escapePattern = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** One page of the signed-in user's searches, most recent first. */
export async function listOwnSearches(page: number, query = "") {
  const visitor = await getVisitor();
  if (!visitor?.user) return { searches: [], hasMore: false };

  const pattern = new RegExp(escapePattern(query), "i");
  const found = await SearchInput.find({
    ...ownerOf(visitor),
    ...(query && {
      $or: [{ searchInput: pattern }, { "turns.question": pattern }],
    }),
  })
    .select("searchInput updatedAt turns._id turns.mode")
    .sort({ updatedAt: -1, _id: -1 })
    .skip((page - 1) * HISTORY_PAGE_SIZE)
    .limit(HISTORY_PAGE_SIZE + 1)
    .lean();
  return {
    searches: found.slice(0, HISTORY_PAGE_SIZE).map((search) => ({
      id: search._id.toString(),
      title: search.searchInput,
      updatedAt: search.updatedAt,
      questionCount: Math.max(search.turns?.length ?? 0, 1),
      // Plain database objects don't get the default mode.
      usesWeb: !search.turns?.length || search.turns.some(({ mode }) => mode !== "direct"),
    })),
    hasMore: found.length > HISTORY_PAGE_SIZE,
  };
}

/** Deletes every search of this visitor, signed in or not. */
export async function deleteOwnSearches() {
  const visitor = await getVisitor();
  if (visitor) await SearchInput.deleteMany(ownerOf(visitor));
}
