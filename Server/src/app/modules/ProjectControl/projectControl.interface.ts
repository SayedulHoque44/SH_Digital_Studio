import { Types } from "mongoose";

/*
 * Remote on/off switch for a client's deployed site and API.
 * The target site reads the public status URL (by `_id`) and shows its
 * "temporarily unavailable" page when a switch is off.
 */
export type TProjectControl = {
  name: string;
  // Optional link to the private client tracker record (admin display only)
  clientProject?: Types.ObjectId | null;
  // Website (frontend) on/off
  clientEnabled: boolean;
  // Backend API on/off
  serverEnabled: boolean;
  // Optional line the target site may show on its unavailable page
  message?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type TProjectControlPayload = Partial<Omit<TProjectControl, "clientProject" | "createdAt" | "updatedAt">> & {
  clientProject?: string | null;
};
