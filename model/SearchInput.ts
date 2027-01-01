import mongoose, { Schema } from "mongoose";

export interface Source {
  title: string;
  url: string;
  content: string;
}

/** Notes shown next to an answer. Everything in them was found in a source. */
export interface Insights {
  facts: { label: string; value: string }[];
  disagreement: {
    topic: string;
    /** `source` counts from 1, like the citations. */
    claims: { value: string; source: number }[];
  } | null;
  nextQuestions: string[];
}

/** One question and its answer. Only the last turn of a search can be unanswered. */
export interface Turn {
  _id: mongoose.Types.ObjectId;
  question: string;
  answer?: string;
  sources: Source[];
  insights?: Insights;
  /** Set while an answer is being written, so it is never generated twice. */
  startedAt?: Date;
  attempts: number;
}

export interface SearchInputSchemaI {
  /** The first question, used as the title. */
  searchInput: string;
  /** Every search belongs to either a user or a guest. */
  user?: mongoose.Types.ObjectId;
  guestId?: string;
  turns: Turn[];
  createdAt: Date;
  updatedAt: Date;
}

const sourceSchema = new Schema<Source>(
  {
    title: { type: String, required: true },
    url: { type: String, required: true },
    content: { type: String, default: "" },
  },
  { _id: false }
);

const turnSchema = new Schema<Turn>({
  question: { type: String, required: true },
  answer: String,
  sources: { type: [sourceSchema], default: [] },
  insights: { type: Schema.Types.Mixed },
  startedAt: Date,
  attempts: { type: Number, default: 0 },
});

const searchInputSchema = new Schema<SearchInputSchemaI>(
  {
    searchInput: { type: String, default: null },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    guestId: { type: String, index: true, sparse: true },
    turns: { type: [turnSchema], default: [] },
  },
  { timestamps: true }
);

// The Library lists a user's searches by most recent.
searchInputSchema.index({ user: 1, updatedAt: -1 });

export const SearchInput =
  (mongoose.models.SearchInput as mongoose.Model<SearchInputSchemaI>) ||
  mongoose.model<SearchInputSchemaI>("SearchInput", searchInputSchema);
