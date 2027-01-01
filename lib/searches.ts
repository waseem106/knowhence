import mongoose from "mongoose";
import { getCurrentDbUser } from "@/lib/currentDbUser";
import { SearchInput } from "@/model/SearchInput";

/** Returns a search only if it belongs to the signed-in user, otherwise null. */
export async function getOwnSearch(id: string) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;

  const user = await getCurrentDbUser();
  if (!user) return null;

  return SearchInput.findOne({ _id: id, user: user._id });
}
