import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ListState, when } from "@/components/AccountParts";
import { AddUser } from "@/components/AddUser";
import { DeleteAccount } from "@/components/DeleteAccount";
import { Table } from "@/components/Table";
import { adminUsers } from "@/lib/account-data";

export function Users() {
  const users = useQuery({
    queryKey: ["admin-users"],
    queryFn: adminUsers,
    refetchInterval: 60_000,
  });
  const [find, setFind] = useState("");
  const words = find.trim().toLowerCase();
  const shown = users.data?.filter((u) =>
    `${u.email} ${u.car ?? ""}`.toLowerCase().includes(words),
  );
  return (
    <section>
      <h2 className="text-xl font-semibold">Registered users</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        The newest 500. Phone numbers are not shown here.
      </p>
      <AddUser />
      <label className="mt-4 block max-w-sm text-sm font-medium">
        Find by email or car
        <input
          type="search"
          className="field-input mt-2"
          value={find}
          onChange={(e) => setFind(e.target.value)}
        />
      </label>
      <ListState query={users} empty="Nobody has registered yet.">
        <Table
          head={["Email", "Type", "Car", "Range", "Bookings", "Joined", "Last sign-in", "Delete"]}
        >
          {shown?.map((u) => (
            <tr key={u.email}>
              <td className="break-all">{u.email}</td>
              <td>{u.is_admin ? "Admin" : u.is_owner ? "Station owner" : "Driver"}</td>
              <td>{u.car ?? "Not saved"}</td>
              <td>{u.range_km ? `${u.range_km} km` : "Not saved"}</td>
              <td className="font-mono">{u.bookings}</td>
              <td>{when(u.joined)}</td>
              <td>{u.last_sign_in ? when(u.last_sign_in) : u.confirmed ? "Never" : "Invited"}</td>
              <td>{!u.is_admin && <DeleteAccount id={u.id} email={u.email} />}</td>
            </tr>
          ))}
        </Table>
      </ListState>
    </section>
  );
}
