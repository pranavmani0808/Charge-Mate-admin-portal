import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ListState, PageTitle, when } from "@/components/AccountParts";
import { AddOwner } from "@/components/AddOwner";
import { DeleteAccount } from "@/components/DeleteAccount";
import { Requests } from "@/components/Requests";
import { SignIn } from "@/components/SignIn";
import { Stations } from "@/components/Stations";
import { Table } from "@/components/Table";
import { Users } from "@/components/Users";
import { StaffStatus } from "@/components/StaffStatus";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import {
  adminBookings,
  adminCounts,
  adminUsers,
  adminWeekly,
  chargeReports,
  allClaims,
  decideClaim,
  isAdmin,
  stationById,
  stationNumbers,
  type StationClaim,
} from "@/lib/account-data";
import { ALL_DIRECTORY_STATIONS, maxKw, POWER_TIERS } from "@/lib/demo-data";
import { pageMeta, stationUrl } from "@/lib/site";
import { staffOffer, staffUpdate, useStationLive } from "@/lib/station-live";

const TABS = [
  ["overview", "Overview"],
  ["users", "Users"],
  ["stations", "Stations"],
  ["requests", "New stations"],
  ["bookings", "Bookings"],
  ["owners", "Station owners"],
] as const;
type Tab = (typeof TABS)[number][0];

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => {
    const tab = TABS.find(([id]) => id === s["tab"])?.[0];
    return tab ? { tab } : {};
  },
  head: () => pageMeta("Admin", "ChargeMate admin."),
  component: AdminPage,
});

function AdminPage() {
  const { tab = "overview" } = Route.useSearch();
  const { user } = useAccount();
  const admin = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: isAdmin,
    enabled: Boolean(user),
  });
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-8 md:px-8">
      <PageTitle title="Admin" />
      {!user ? (
        <SignIn title="Admin sign-in" text="Use your admin email." />
      ) : admin.data ? (
        <>
          <nav aria-label="Admin sections" className="mb-8 flex flex-wrap gap-2">
            {TABS.map(([id, label]) => (
              <Button key={id} asChild size="sm" variant={id === tab ? "default" : "outline"}>
                <Link to="/" search={{ tab: id }} aria-current={id === tab ? "page" : undefined}>
                  {label}
                </Link>
              </Button>
            ))}
          </nav>
          <div className="space-y-12">
            {tab === "overview" && (
              <>
                <Overview />
                <Weekly />
                <Demand />
              </>
            )}
            {tab === "users" && <Users />}
            {tab === "stations" && (
              <>
                <Stations />
                <Staffed />
              </>
            )}
            {tab === "requests" && <Requests />}
            {tab === "bookings" && <Bookings />}
            {tab === "owners" && <Claims />}
          </div>
        </>
      ) : (
        <p className="text-sm">
          {admin.isPending
            ? "Checking…"
            : admin.isError
              ? "Could not check your access. Reload to try again."
              : "This account has no admin access."}
        </p>
      )}
    </main>
  );
}

const POWER = POWER_TIERS.map((t) => ({
  label: t.label,
  count: ALL_DIRECTORY_STATIONS.filter((s) => maxKw(s) >= t.min && maxKw(s) <= t.max).length,
}));
const POWER_UNKNOWN = ALL_DIRECTORY_STATIONS.length - POWER.reduce((sum, t) => sum + t.count, 0);

function Numbers({ items }: { items: [string, number | string][] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end">
          <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Weekly() {
  const weeks = useQuery({ queryKey: ["admin-weekly"], queryFn: adminWeekly });
  return (
    <section>
      <h2 className="text-xl font-semibold">Week by week</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Weeks start on Monday, India time. Deleted accounts and their bookings drop out.
      </p>
      <ListState query={weeks} empty="No numbers yet.">
        <Table
          head={[
            "Week of",
            "New users",
            "Bookings",
            "Owner requests",
            "Riders saying they charged",
          ]}
        >
          {weeks.data?.map((w) => (
            <tr key={w.week}>
              <td>
                {new Date(`${w.week}T00:00`).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </td>
              {[w.accounts, w.bookings, w.owner_requests, w.charge_reports].map((v, i) => (
                <td key={i} className="font-mono">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </Table>
      </ListState>
    </section>
  );
}

function Overview() {
  const charged = useQuery({ queryKey: ["charge-reports"], queryFn: chargeReports });
  const counts = useQuery({
    queryKey: ["admin-counts"],
    queryFn: adminCounts,
    refetchInterval: 60_000,
  });
  const live = useStationLive();
  const prices = [...live.values()].flatMap((r) =>
    r.price_per_kwh ? [Number(r.price_per_kwh)] : [],
  );
  const range = !prices.length
    ? "None yet"
    : Math.min(...prices) === Math.max(...prices)
      ? `₹${prices[0]}`
      : `₹${Math.min(...prices)} to ₹${Math.max(...prices)}`;
  return (
    <section>
      <h2 className="text-xl font-semibold">Overview</h2>
      <Numbers
        items={[
          ["stations listed", ALL_DIRECTORY_STATIONS.length],
          ["times riders said they charged", charged.data ?? "…"],
          ["registered users", counts.data?.accounts ?? "…"],
          ["drivers who saved their details", counts.data?.drivers ?? "…"],
          ["approved station owners", counts.data?.owners ?? "…"],
        ]}
      />
      <p className="mt-4 text-xs text-muted-foreground">
        ChargeMate is not connected to the chargers, so it cannot count real charging sessions or
        payments. Riders choose to say they charged, and most will not.
      </p>
      <h3 className="mt-6 text-sm font-semibold">Fastest charger at each listed station</h3>
      <Numbers
        items={[
          ...POWER.map((t): [string, number] => [t.label, t.count]),
          ["power not known", POWER_UNKNOWN],
        ]}
      />
      <h3 className="mt-6 text-sm font-semibold">Price per kWh</h3>
      <Numbers
        items={[[`across stations whose staff gave a price (${prices.length} so far)`, range]]}
      />
    </section>
  );
}

function Staffed() {
  const live = useStationLive();
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations with staff on ChargeMate</h2>
      {live.size === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">None yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {[...live.values()].map((r) => (
            <li key={r.station_id} className="rounded-md border border-border bg-card p-4 text-sm">
              <a href={stationUrl(r.station_id)} className="font-semibold hover:text-moss">
                {stationById(r.station_id)?.name ?? r.station_id}
              </a>
              <p className="mt-1 text-xs text-muted-foreground">
                {!staffUpdate(r) && !staffOffer(r) && "No status, power or price set yet."}
              </p>
              <StaffStatus live={r} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const coming = (now: number) => (b: { arrive_at: string; status: string }) =>
  Date.parse(b.arrive_at) >= now && b.status !== "cancelled";

const STATUS = {
  waiting: "Waiting for the station",
  ready: "Accepted",
  busy: "Station said busy",
  down: "Station said not working",
  cancelled: "Cancelled",
};

function Bookings() {
  const now = Date.now();
  const bookings = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: adminBookings,
    refetchInterval: 20_000,
  });
  return (
    <section>
      <h2 className="text-xl font-semibold">Bookings and arrivals</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        The latest 200. You can look, not book. Phone numbers stay with the station.
      </p>
      <ListState query={bookings} empty="No bookings yet.">
        {(
          [
            ["Coming up", (bookings.data ?? []).filter(coming(now)).reverse()],
            ["History", (bookings.data ?? []).filter((b) => !coming(now)(b))],
          ] as const
        ).map(([title, rows]) => (
          <div key={title} className="mt-6">
            <h3 className="font-semibold">
              {title} <span className="font-normal text-muted-foreground">({rows.length})</span>
            </h3>
            {rows.length > 0 && (
              <Table head={["Station", "Arrival", "Car", "Status", "Added by"]}>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td>{stationById(b.station_id)?.name ?? b.station_name}</td>
                    <td>{when(b.arrive_at)}</td>
                    <td>{b.car || "Not given"}</td>
                    <td>{STATUS[b.status]}</td>
                    <td>{b.added_by_station ? "Station" : "Driver"}</td>
                  </tr>
                ))}
              </Table>
            )}
          </div>
        ))}
      </ListState>
    </section>
  );
}

function Claims() {
  const client = useQueryClient();
  const claims = useQuery({
    queryKey: ["all-claims"],
    queryFn: allClaims,
    refetchInterval: 60_000,
  });
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => decideClaim(id, approve),
    onSettled: () => void client.invalidateQueries({ queryKey: ["all-claims"] }),
  });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: adminUsers });
  const order = (c: StationClaim) => (c.status === "pending" ? 0 : 1);
  const sorted = [...(claims.data ?? [])].sort((a, b) => order(a) - order(b));
  return (
    <section>
      <h2 className="text-xl font-semibold">People who say they run a station</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Call them before you approve. An approved owner speaks for the station to every driver.
      </p>
      <AddOwner />
      <ListState query={claims} empty="Nobody has asked yet.">
        <ul className="mt-4 space-y-3">
          {sorted.map((c) => (
            <li key={c.id} className="rounded-md border border-border bg-card p-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <a href={stationUrl(c.station_id)} className="font-semibold hover:text-moss">
                  {stationById(c.station_id)?.name ?? c.station_name}
                </a>
                <span className="text-xs text-muted-foreground">
                  {c.status}, asked {when(c.created_at)}
                </span>
              </div>
              <p className="mt-2">
                {c.contact_name},{" "}
                <a className="text-moss underline" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>
                  {c.phone}
                </a>
              </p>
              <p className="mt-1 break-words text-muted-foreground">{c.proof}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.status !== "approved" && (
                  <Button
                    size="sm"
                    variant="lime"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: c.id, approve: true })}
                  >
                    Approve
                  </Button>
                )}
                {c.status !== "rejected" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: c.id, approve: false })}
                  >
                    {c.status === "approved" ? "Remove as owner" : "Reject"}
                  </Button>
                )}
                {users.data
                  ?.filter((u) => u.id === c.user_id && !u.is_admin)
                  .map((u) => (
                    <DeleteAccount key={u.id} id={u.id} email={u.email} />
                  ))}
              </div>
            </li>
          ))}
        </ul>
      </ListState>
      {decide.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {decide.error.message}
        </p>
      )}
    </section>
  );
}

function Demand() {
  const numbers = useQuery({ queryKey: ["station-numbers", "all"], queryFn: stationNumbers });
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations drivers want most</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Last 30 days. Call the top ones first, with their own numbers. Anyone can tap, so treat a
        sudden jump with care.
      </p>
      <ListState query={numbers} empty="No taps counted yet.">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-y border-border bg-muted text-xs text-muted-foreground">
              <tr>
                {["Station", "Directions", "Want to charge", "Saved trips", "Asked"].map((h) => (
                  <th key={h} className="px-3 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {numbers.data?.map((n) => (
                <tr key={n.station_id} className="border-b border-border">
                  <td className="px-3 py-3">
                    <a href={stationUrl(n.station_id)} className="font-medium hover:text-moss">
                      {stationById(n.station_id)?.name ?? n.station_id}
                    </a>
                  </td>
                  {[n.directions, n.wants, n.trips, n.requests].map((v, i) => (
                    <td key={i} className="px-3 py-3 font-mono">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListState>
    </section>
  );
}
