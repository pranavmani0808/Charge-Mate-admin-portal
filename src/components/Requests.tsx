import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ListState, when } from "@/components/AccountParts";
import { Button } from "@/components/ui/button";
import { allSubmissions, decideSubmission, photoUrl, type Submission } from "@/lib/account-data";
import { ALL_DIRECTORY_STATIONS } from "@/lib/demo-data";
import { stationUrl } from "@/lib/site";

/** Listed stations within about 200 m, so the same site is not added twice. */
const nearby = (s: Submission) =>
  ALL_DIRECTORY_STATIONS.filter(
    (d) =>
      d.lat &&
      d.lng &&
      Math.hypot(d.lat - s.lat, (d.lng - s.lng) * Math.cos((s.lat * Math.PI) / 180)) * 111.2 <= 0.2,
  );

export function Requests() {
  const client = useQueryClient();
  const sent = useQuery({
    queryKey: ["all-submissions"],
    queryFn: allSubmissions,
    refetchInterval: 60_000,
  });
  const decide = useMutation({
    mutationFn: ({ id, approve, note }: { id: string; approve: boolean; note?: string }) =>
      decideSubmission(id, approve, note),
    onSettled: () => void client.invalidateQueries(),
  });
  const order = (s: Submission) => (s.status === "pending" ? 0 : 1);
  const sorted = [...(sent.data ?? [])].sort((a, b) => order(a) - order(b));
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations sent in by owners</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Call the owner and look at the photos before you approve. An approved station shows on the
        driver site, and the sender becomes its owner.
      </p>
      <ListState query={sent} empty="No owner has sent a station yet.">
        <ul className="mt-4 space-y-4">
          {sorted.map((s) => {
            const close = s.status === "pending" ? nearby(s) : [];
            return (
              <li key={s.id} className="rounded-md border border-border bg-card p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">{s.station_name}</h3>
                  <span className="text-xs text-muted-foreground">
                    {s.status}, sent {when(s.created_at)}
                  </span>
                </div>
                <p className="mt-1">
                  {s.address}, {s.town}
                </p>
                <a
                  className="text-moss underline"
                  href={`https://www.google.com/maps?q=${s.lat},${s.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  See the spot on a map
                </a>
                <ul className="mt-2">
                  {s.connectors.map((c, i) => (
                    <li key={i}>
                      {c.type}, {c.kw} kW × {c.count}
                    </li>
                  ))}
                </ul>
                <p>{s.price_per_kwh ? `₹${s.price_per_kwh} per kWh` : "No price given"}</p>
                <ul className="mt-3 grid grid-cols-3 gap-2">
                  {s.photos.map((p, i) => (
                    <li key={p}>
                      <a href={photoUrl(p)} target="_blank" rel="noreferrer">
                        <img
                          src={photoUrl(p)}
                          alt={`${s.station_name}, photo ${i + 1}`}
                          className="aspect-[4/3] w-full rounded-md border border-border object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-3">
                  {s.contact_name},{" "}
                  <a className="text-moss underline" href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>
                    {s.phone}
                  </a>
                </p>
                {close.length > 0 && (
                  <p className="mt-2 font-medium text-destructive">
                    Already listed within 200 m:{" "}
                    {close.map((d) => (
                      <a key={d.id} href={stationUrl(d.id)} className="mr-2 underline">
                        {d.name}
                      </a>
                    ))}
                  </p>
                )}
                <div className="mt-3 flex gap-2">
                  {s.status !== "approved" && (
                    <Button
                      size="sm"
                      variant="lime"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: s.id, approve: true })}
                    >
                      Approve station
                    </Button>
                  )}
                  {s.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decide.isPending}
                      onClick={() => {
                        if (s.status === "approved") {
                          if (confirm(`Take ${s.station_name} off the driver site?`))
                            decide.mutate({ id: s.id, approve: false });
                          return;
                        }
                        const note = prompt("Why not? The owner sees this. (optional)");
                        if (note !== null) decide.mutate({ id: s.id, approve: false, note });
                      }}
                    >
                      {s.status === "approved" ? "Remove from driver site" : "Reject"}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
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
