import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { invite } from "@/lib/invite";
import { DRIVER_SITE } from "@/lib/site";

export function AddUser() {
  const client = useQueryClient();
  const add = useMutation({
    mutationFn: (email: string) => invite(email, `${DRIVER_SITE}/account`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate(String(new FormData(e.currentTarget).get("email")).trim());
      }}
      onChange={() => add.isSuccess && add.reset()}
      className="mt-4 max-w-md"
    >
      <label className="block text-sm font-medium">
        Add a user by email
        <span className="mt-2 flex gap-2">
          <input name="email" type="email" required className="field-input" />
          <Button type="submit" variant="lime" className="h-11" disabled={add.isPending}>
            Add user
          </Button>
        </span>
      </label>
      {add.isSuccess && (
        <p role="status" className="mt-2 text-xs">
          Sign-in email sent.
        </p>
      )}
      {add.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {add.error.message}
        </p>
      )}
    </form>
  );
}
