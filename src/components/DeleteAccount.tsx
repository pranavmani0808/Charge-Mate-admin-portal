import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { deleteAccount } from "@/lib/account-data";

export function DeleteAccount({ id, email }: { id: string; email: string }) {
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: deleteAccount,
    onSettled: () => void client.invalidateQueries(),
  });
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        aria-label={`Delete account ${email}`}
        disabled={remove.isPending}
        onClick={() =>
          confirm(
            `Delete ${email} for good? Their car details, trips, bookings, stations and photos go too. This cannot be undone.`,
          ) && remove.mutate(id)
        }
      >
        Delete account
      </Button>
      {remove.error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {remove.error.message}
        </p>
      )}
    </>
  );
}
