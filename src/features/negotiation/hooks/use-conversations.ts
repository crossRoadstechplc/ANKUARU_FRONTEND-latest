import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  archiveConversation,
  fetchConversation,
  fetchConversations,
  fetchMessages,
  fetchUnreadConversations,
  markConversationRead,
  sendMessage,
  unarchiveConversation,
  type ConversationBox,
  type MessagePage,
  type ThreadMessage,
} from "@/features/negotiation/api/conversations.api";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Refreshes every conversation list, the unread count and the open thread's
 * details, but not loaded message pages: new entries are added to those in place.
 */
export function refreshConversations(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: queryKeys.me.inquiries,
    predicate: (query) => query.queryKey[4] !== "messages",
  });
}

/** Adds an entry to the newest loaded page of a thread, once. */
export function addThreadMessage(queryClient: QueryClient, message: ThreadMessage) {
  queryClient.setQueryData<InfiniteData<MessagePage, string | null>>(
    queryKeys.me.conversationMessages(message.inquiry_id),
    (data) => {
      if (!data?.pages.length) return data;
      if (data.pages.some((page) => page.items.some((item) => item.id === message.id))) return data;
      const [first, ...rest] = data.pages;
      return { ...data, pages: [{ ...first!, items: [message, ...first!.items] }, ...rest] };
    },
  );
}

export function useConversations(box: ConversationBox, search: string) {
  const signedIn = useSession().status === "signed-in";
  return useQuery({
    queryKey: queryKeys.me.conversations(box, search),
    queryFn: () => fetchConversations(box, search),
    enabled: signedIn,
    placeholderData: (previous) => previous,
  });
}

/** Conversations with something the trader has not read: the nav badge. */
export function useUnreadConversations() {
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.me.unreadMessages,
    queryFn: fetchUnreadConversations,
    enabled: signedIn,
    refetchInterval: 120_000,
  });
  return query.data ?? 0;
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.me.conversation(id ?? ""),
    queryFn: () => fetchConversation(id!),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useThreadMessages(id: string | undefined) {
  return useInfiniteQuery({
    queryKey: queryKeys.me.conversationMessages(id ?? ""),
    queryFn: ({ pageParam }) => fetchMessages(id!, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    enabled: Boolean(id),
  });
}

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => sendMessage(id, body),
    onSuccess: (message) => {
      addThreadMessage(queryClient, message);
      void refreshConversations(queryClient);
    },
  });
}

export function useArchiveConversation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (archived: boolean) =>
      archived ? archiveConversation(id) : unarchiveConversation(id),
    onSuccess: () => refreshConversations(queryClient),
  });
}

/**
 * Marks the thread read when it opens and whenever a new entry from the other
 * side arrives while it is open and the tab is in view.
 */
export function useMarkThreadRead(id: string | undefined, newestOther: string | undefined) {
  const queryClient = useQueryClient();
  const marked = useRef<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const key = `${id}:${newestOther ?? ""}`;
    const mark = () => {
      if (document.visibilityState !== "visible" || marked.current === key) return;
      marked.current = key;
      void markConversationRead(id)
        .then(() => {
          void refreshConversations(queryClient);
          void queryClient.invalidateQueries({ queryKey: queryKeys.me.notifications });
        })
        .catch(() => {
          marked.current = null;
        });
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [id, newestOther, queryClient]);
}
