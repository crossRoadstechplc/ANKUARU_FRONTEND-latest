import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationFeed,
} from "@/features/dashboard/api/notifications.api";
import { subscribeToRealtime } from "@/features/marketplace/api/marketplace.api";
import type { ConversationDetail } from "@/features/negotiation/api/conversations.api";
import {
  addThreadMessage,
  refreshConversations,
} from "@/features/negotiation/hooks/use-conversations";
import { queryKeys } from "@/shared/api/query-keys";

const EMPTY: NotificationFeed = { data: [], unread_count: 0 };

/**
 * The signed-in trader's notifications, kept live: a pushed listing alert is added
 * at once, and a pushed inquiry or message refreshes the conversation lists.
 */
export function useNotifications() {
  const signedIn = useSession().status === "signed-in";
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.me.notifications,
    queryFn: fetchNotifications,
    enabled: signedIn,
  });

  useEffect(() => {
    if (!signedIn) return;
    return subscribeToRealtime((event) => {
      if (event.event_type === "inquiry.created") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
        return;
      }
      if (event.event_type === "message.created") {
        // An open thread shows the entry at once; lists and the badge reload.
        addThreadMessage(queryClient, event.message);
        void refreshConversations(queryClient);
        return;
      }
      if (event.event_type === "conversation.read") {
        // The other side read the thread: "Seen" shows under the trader's messages.
        queryClient.setQueryData<ConversationDetail>(
          queryKeys.me.conversation(event.inquiry_id),
          (detail) => (detail ? { ...detail, counterpart_last_read_at: event.read_at } : detail),
        );
        return;
      }
      // Quotation changes add entries to a conversation without a message event.
      const thread = event.notification.inquiry_id;
      if (thread) {
        void refreshConversations(queryClient);
        void queryClient.invalidateQueries({
          queryKey: queryKeys.me.conversationMessages(thread),
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.quotations });
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.orders });
      }
      if (event.notification.kind === "announcement") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.announcements });
      }
      // A listing-view notification is updated in place, so a known id moves
      // to the top with its new text instead of being counted again.
      queryClient.setQueryData<NotificationFeed>(queryKeys.me.notifications, (feed = EMPTY) => {
        const known = feed.data.some((item) => item.id === event.notification.id);
        return {
          data: [
            event.notification,
            ...feed.data.filter((item) => item.id !== event.notification.id),
          ],
          unread_count: known ? feed.unread_count : feed.unread_count + 1,
        };
      });
    });
  }, [signedIn, queryClient]);

  return { ...(query.data ?? EMPTY), isPending: query.isLoading };
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: ({ unread_count }, id) =>
      queryClient.setQueryData<NotificationFeed>(queryKeys.me.notifications, (feed) =>
        feed
          ? {
              unread_count,
              data: feed.data.map((item) =>
                item.id === id && !item.read_at
                  ? { ...item, read_at: new Date().toISOString() }
                  : item,
              ),
            }
          : feed,
      ),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      queryClient.setQueryData<NotificationFeed>(queryKeys.me.notifications, (feed) =>
        feed
          ? {
              unread_count: 0,
              data: feed.data.map((item) => ({
                ...item,
                read_at: item.read_at ?? new Date().toISOString(),
              })),
            }
          : feed,
      ),
  });
}
