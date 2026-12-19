import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

/** Throws when a save or delete request reports an error. */
export async function ok(request: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await request;
  if (error) throw new Error(error.message);
}

export function useCrmMutation<T = void>(
  action: (input: T) => Promise<void>,
  successMessage: string,
  onDone?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success(successMessage);
      onDone?.();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
}

export type CrmTable = "clients" | "contacts" | "deals" | "projects" | "invoices";

export async function deleteRow(table: CrmTable, id: string) {
  switch (table) {
    case "clients":
      return ok(supabase.from("clients").delete().eq("id", id));
    case "contacts":
      return ok(supabase.from("contacts").delete().eq("id", id));
    case "deals":
      return ok(supabase.from("deals").delete().eq("id", id));
    case "projects":
      return ok(supabase.from("projects").delete().eq("id", id));
    case "invoices":
      return ok(supabase.from("invoices").delete().eq("id", id));
    default:
      return undefined;
  }
}
