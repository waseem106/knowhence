import mongoose, { Schema } from "mongoose";

interface RateLimitSchemaI {
  _id: string;
  count: number;
  expiresAt: Date;
}

const rateLimitSchema = new Schema<RateLimitSchemaI>({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  // MongoDB deletes each counter once its day is over.
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const RateLimit =
  (mongoose.models.RateLimit as mongoose.Model<RateLimitSchemaI>) ||
  mongoose.model<RateLimitSchemaI>("RateLimit", rateLimitSchema);
