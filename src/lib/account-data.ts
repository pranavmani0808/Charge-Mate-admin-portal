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
  decided_at: string | null;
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

export interface AdminUser {
  id: string;
  confirmed: boolean;
  email: string;
  joined: string;
  last_sign_in: string | null;
  car: string | null;
  range_km: number | null;
  is_owner: boolean;
  is_admin: boolean;
  bookings: number;
}
export const adminUsers = async () => check(await db().rpc("admin_users")) as AdminUser[];

export interface AdminWeek {
  week: string;
  accounts: number;
  bookings: number;
  owner_requests: number;
  charge_reports: number;
}
export const adminWeekly = async () => check(await db().rpc("admin_weekly")) as AdminWeek[];

/** Check-ins where a rider said they charged. Riders choose to send these; most do not. */
export const chargeReports = async () => {
  const { count, error } = await db()
    .from("rider_checkins")
    .select("id", { count: "exact", head: true })
    .in("status", ["worked_great", "slow_charging"]);
  check({ data: null, error });
  return count ?? 0;
};

export interface Submission {
  id: string;
  created_at: string;
  user_id: string;
  station_name: string;
  address: string;
  town: string;
  lat: number;
  lng: number;
  connectors: { type: string; kw: number; count: number }[];
  price_per_kwh: number | null;
  contact_name: string;
  phone: string;
  photos: string[];
  status: "pending" | "approved" | "rejected";
  admin_note: string;
}
export const allSubmissions = async () =>
  check(
    await db()
      .from("station_submissions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ) as Submission[];

export const decideSubmission = async (submission: string, approve: boolean, note = "") => {
  check(await db().rpc("decide_submission", { submission, approve, note }));
};

export const photoUrl = (path: string) =>
  db().storage.from("station-photos").getPublicUrl(path).data.publicUrl;

/** Deletes the account and everything saved under it, photos included. */
export async function deleteAccount(id: string) {
  check(await db().rpc("admin_delete_user", { target: id }));
  const bucket = db().storage.from("station-photos");
  const { data } = await bucket.list(id, { limit: 100 });
  if (data?.length) await bucket.remove(data.map((f) => `${id}/${f.name}`));
}

export const addOwner = async (owner: {
  owner_email: string;
  station: string;
  station_title: string;
  contact: string;
  contact_phone: string;
}) => {
  check(await db().rpc("admin_add_owner", owner));
};
