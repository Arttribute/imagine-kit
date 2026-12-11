import { isObjectIdOrHexString } from "mongoose";
import App from "@/models/App";
import { getSessionUserId } from "@/lib/configs/auth/session";

export const publicWorlds = { is_published: true, is_private: { $ne: true } };
export const publicOwnerFields = "username display_name fullname profile_image";

export function visibleWorlds(userId: string | null) {
  return userId ? { $or: [{ owner: userId }, publicWorlds] } : publicWorlds;
}

export async function canReadWorld(worldId: string | null) {
  if (!isObjectIdOrHexString(worldId)) return false;

  const userId = await getSessionUserId();
  return Boolean(await App.exists({ _id: worldId, ...visibleWorlds(userId) }));
}

export async function canEditWorlds(worldIds: unknown[], userId: string) {
  const uniqueIds = [...new Set(worldIds)];
  if (!uniqueIds.every((id) => typeof id === "string" && isObjectIdOrHexString(id))) {
    return false;
  }
  if (uniqueIds.length === 0) return true;
  const ownedCount = await App.countDocuments({ _id: { $in: uniqueIds }, owner: userId });
  return ownedCount === uniqueIds.length;
}
