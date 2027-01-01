import { ALL_DIRECTORY_STATIONS, type Station } from "./demo-data";
import type { StaffState } from "./station-live";
import { supabase } from "./supabase";

/** Reads and writes behind the driver, station owner and admin pages. Access rules live in the database. */

const db = () => {
  if (!supabase) throw new Error("Accounts are not available on this site yet.");
  return supabase;
};

/** Messages the database writes for people carry code P0001; anything else stays in the console. */
function check<T>(result: { data: T; error: { code?: string; message: string } | null }): T {
  if (!result.error) return result.data;
  console.error(result.error.message);
  throw new Error(
    result.error.code === "P0001"
      ? result.error.message
      : "That was not saved. Check your connection, then try again.",
  );
}

const BY_ID = new Map(ALL_DIRECTORY_STATIONS.map((s) => [s.id, s]));
export const stationById = (id: string): Station | undefined => BY_ID.get(id);

export type RequestStatus = "waiting" | "ready" | "busy" | "down" | "cancelled";

export interface ChargeRequest {
  id: string;
  created_at: string;
  user_id: string;
  station_id: string;
  station_name: string;
  driver_name: string;
  car: string;
  connector: string;
  arrive_at: string;
  phone: string | null;
  status: RequestStatus;
  reply_note: string;
  replied_at: string | null;
  added_by_station: boolean;
}

export interface StationClaim {
  id: string;
  created_at: string;
  station_id: string;
  station_name: string;
  user_id: string;
  contact_name: string;
  phone: string;
  proof: string;
  status: "pending" | "approved" | "rejected";
}

export interface StationNumbers {
  station_id: string;
  directions: number;
  wants: number;
  trips: number;
  requests: number;
}

export const stationNumbers = async () =>
  check(await db().rpc("station_numbers")) as StationNumbers[];

export const isAdmin = async () => Boolean(check(await db().rpc("is_admin")));

export const allClaims = async () =>
  check(
    await db()
      .from("station_claims")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ) as StationClaim[];

export interface AdminCounts {
  accounts: number;
  drivers: number;
  owners: number;
}

export const adminCounts = async () =>
  (check(await db().rpc("admin_counts")) as AdminCounts[])[0] ?? null;

export type AdminBooking = Pick<
  ChargeRequest,
  "id" | "station_id" | "station_name" | "arrive_at" | "car" | "status" | "added_by_station"
>;

export const adminBookings = async () => check(await db().rpc("admin_bookings")) as AdminBooking[];

export const decideClaim = async (id: string, approve: boolean) => {
  check(await db().rpc("decide_claim", { claim: id, approve }));
};
