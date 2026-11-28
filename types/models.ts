/**
 * App-level aliases over the generated types/database.ts (`npm run db:types`).
 */
import type { Database } from "@/types/database";

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];

export type Profile = Tables<"profiles">;
export type Facility = Tables<"facilities">;
export type Reservation = Tables<"reservations">;
export type Notification = Tables<"notifications">;
