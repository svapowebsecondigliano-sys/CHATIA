import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useChatStatus() {
  return useQuery(orpc.chat.status.queryOptions({ staleTime: 60_000 }));
}

export function useSuggestions() {
  return useQuery(orpc.chat.suggestions.queryOptions({ staleTime: 300_000 }));
}
