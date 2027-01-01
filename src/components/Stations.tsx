import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Table } from "@/components/Table";
import { Button } from "@/components/ui/button";
import { allClaims } from "@/lib/account-data";
import { CITY_NAMES, ELSEWHERE, NEAR_KM, STATIONS_BY_CITY } from "@/lib/cities";
import { maxKw, POWER_TIERS, powerLabel } from "@/lib/demo-data";
import { brandLabel, stationUrl } from "@/lib/site";
import { useStationLive } from "@/lib/station-live";

const MONTH = 30 * 24 * 3600_000;

export function Stations() {
  const live = useStationLive();
  const claims = useQuery({ queryKey: ["all-claims"], queryFn: allClaims });
  const [city, setCity] = useState("Trichy");
  const [shown, setShown] = useState(25);
  // "New" means new on ChargeMate: the station lists do not say when a charger was built
  const joined = new Set(
    claims.data
      ?.filter(
        (c) => c.status === "approved" && Date.now() - Date.parse(c.decided_at ?? "") < MONTH,
      )
      .map((c) => c.station_id),
  );
  const list = STATIONS_BY_CITY.get(city) ?? [];
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations by city and power</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        A city means within {NEAR_KM} km of its centre. Power is the fastest charger at each
        station. “Joined” counts stations whose owner you approved in the last 30 days, because our
        lists do not say when a charger was built.
      </p>
      <Table head={["City", "Stations", ...POWER_TIERS.map((t) => t.label), "Staff now", "Joined"]}>
        {CITY_NAMES.map((name) => {
          const at = STATIONS_BY_CITY.get(name) ?? [];
          return (
            <tr key={name}>
              <td>
                {name === ELSEWHERE ? (
                  name
                ) : (
                  <button
                    type="button"
                    className="cursor-pointer font-medium underline"
                    onClick={() => {
                      setCity(name);
                      setShown(25);
                    }}
                  >
                    {name}
                  </button>
                )}
              </td>
              <td className="font-mono">{at.length}</td>
              {POWER_TIERS.map((t) => (
                <td key={t.id} className="font-mono">
                  {at.filter((s) => maxKw(s) >= t.min && maxKw(s) <= t.max).length}
                </td>
              ))}
              <td className="font-mono">{at.filter((s) => live.has(s.id)).length}</td>
              <td className="font-mono">{at.filter((s) => joined.has(s.id)).length}</td>
            </tr>
          );
        })}
      </Table>

      <h3 className="mt-8 font-semibold">Stations near {city}</h3>
      <Table head={["Station", "Network", "Power", "Staff on ChargeMate"]}>
        {list.slice(0, shown).map((s) => (
          <tr key={s.id}>
            <td>
              <a href={stationUrl(s.id)} className="font-medium hover:text-moss">
                {s.name}
              </a>
            </td>
            <td>{brandLabel(s.brand)}</td>
            <td>{powerLabel(s)}</td>
            <td>{live.has(s.id) ? "Yes" : "No"}</td>
          </tr>
        ))}
      </Table>
      {list.length > shown && (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setShown(shown + 50)}>
          Show more ({list.length - shown} left)
        </Button>
      )}
    </section>
  );
}
