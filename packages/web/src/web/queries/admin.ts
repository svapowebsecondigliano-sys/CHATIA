import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useAdminStats(enabled: boolean) {
  return useQuery(orpc.admin.stats.queryOptions({ enabled, refetchInterval: 30_000 }));
}

export function useAdminConversations(enabled: boolean) {
  return useQuery(orpc.admin.conversations.queryOptions({ input: { limit: 60 }, enabled }));
}

export function useConversationMessages(conversationId: string | null) {
  return useQuery(
    orpc.admin.conversationMessages.queryOptions({
      input: { conversationId: conversationId ?? "" },
      enabled: Boolean(conversationId),
    }),
  );
}

export function useAdminTickets(enabled: boolean) {
  return useQuery(orpc.admin.tickets.queryOptions({ input: {}, enabled }));
}

export function useKbList(enabled: boolean) {
  return useQuery(orpc.admin.kbList.queryOptions({ enabled }));
}

export function useFaqList(enabled: boolean) {
  return useQuery(orpc.admin.faqList.queryOptions({ enabled }));
}

export function useAdminMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: orpc.admin.key() });

  return {
    login: useMutation(orpc.admin.login.mutationOptions()),
    updateTicket: useMutation(orpc.admin.updateTicket.mutationOptions({ onSuccess: invalidate })),
    kbUpsert: useMutation(orpc.admin.kbUpsert.mutationOptions({ onSuccess: invalidate })),
    kbDelete: useMutation(orpc.admin.kbDelete.mutationOptions({ onSuccess: invalidate })),
    faqUpsert: useMutation(orpc.admin.faqUpsert.mutationOptions({ onSuccess: invalidate })),
    faqDelete: useMutation(orpc.admin.faqDelete.mutationOptions({ onSuccess: invalidate })),
    deleteConversation: useMutation(
      orpc.admin.deleteConversation.mutationOptions({ onSuccess: invalidate }),
    ),
  };
}
