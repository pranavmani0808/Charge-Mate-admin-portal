import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { addOwner, adminUsers } from "@/lib/account-data";
import { ALL_DIRECTORY_STATIONS, type Station } from "@/lib/demo-data";
import { invite } from "@/lib/invite";
import { brandLabel, OWNER_SITE } from "@/lib/site";

export function AddOwner() {
  const client = useQueryClient();
  const [station, setStation] = useState<Station>();
  const [query, setQuery] = useState("");
  const add = useMutation({
    mutationFn: async (o: Parameters<typeof addOwner>[0]) => {
      const known = (await adminUsers()).some(
        (u) => u.email.toLowerCase() === o.owner_email.toLowerCase(),
      );
      // A new person first gets a sign-in email, which creates their account
      if (!known) await invite(o.owner_email, OWNER_SITE);
      await addOwner(o);
    },
    onSuccess: () => {
      setStation(undefined);
      setQuery("");
      void client.invalidateQueries();
    },
  });
  const words = query.trim().toLowerCase();
  const found =
    words.length < 3
      ? []
      : ALL_DIRECTORY_STATIONS.filter((s) => {
          const text =
            `${s.name} ${brandLabel(s.brand)} ${s.town} ${s.address ?? ""}`.toLowerCase();
          return words.split(/\s+/).every((w) => text.includes(w));
        }).slice(0, 6);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    add.mutate({
      owner_email: text("email"),
      station: station!.id,
      station_title: station!.name.slice(0, 200),
      contact: text("name"),
      contact_phone: text("phone"),
    });
  };

  return (
    <div className="mt-4 max-w-xl rounded-md border border-border bg-card p-4 text-sm">
      <h3 className="font-semibold">Add a station owner</h3>
      {!station ? (
        <>
          <label className="mt-3 block font-medium">
            First, find their station
            <input
              type="search"
              className="field-input mt-2"
              placeholder="Station name, network or town"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                add.reset();
              }}
            />
          </label>
          <ul className="mt-2 divide-y divide-border">
            {found.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {s.name}
                  <span className="block text-xs text-muted-foreground">
                    {brandLabel(s.brand)} · {s.address ?? s.town}
                  </span>
                </span>
                <Button size="sm" variant="outline" onClick={() => setStation(s)}>
                  Choose
                </Button>
              </li>
            ))}
          </ul>
          {add.isSuccess && <p role="status">Owner added.</p>}
        </>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <p>
            {station.name}{" "}
            <button type="button" className="underline" onClick={() => setStation(undefined)}>
              Change
            </button>
          </p>
          <label className="block font-medium">
            Owner’s email
            <input name="email" type="email" required className="field-input mt-2" />
          </label>
          <label className="block font-medium">
            Owner’s name
            <input name="name" required maxLength={80} className="field-input mt-2" />
          </label>
          <label className="block font-medium">
            Owner’s phone
            <input
              name="phone"
              type="tel"
              required
              pattern="\+?[0-9 \(\)\-]{7,20}"
              title="7 to 20 digits"
              className="field-input mt-2"
            />
          </label>
          <Button type="submit" variant="lime" disabled={add.isPending}>
            Add owner
          </Button>
          {add.error && (
            <p role="alert" className="text-destructive">
              {add.error.message}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
