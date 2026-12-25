import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '@/api';
import type { Chat, Message } from '@/lib/types';
import { useSession } from '@/state/session';

type Page = { messages: Message[]; more: boolean };

/** Everyone you have messages with, newest first. */
export function useChats() {
  const { user } = useSession();
  return useQuery({ queryKey: ['chats'], queryFn: api.chats, enabled: !!user, refetchInterval: 30_000 });
}

export const useUnreadMessages = () => useChats().data?.reduce((n, chat) => n + chat.unread, 0) ?? 0;

const chatKey = (personId: string) => ['chat', personId];

/** One chat, newest first, checked every few seconds while it's open. */
export function useChat(personId: string, open: boolean) {
  return useInfiniteQuery({
    queryKey: chatKey(personId),
    queryFn: ({ pageParam }) => api.messages(personId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page: Page) => (page.more ? page.messages.at(-1)?._id : undefined),
    refetchInterval: open ? 4000 : false,
    staleTime: 0,
  });
}

/** Sending, taking back and reading, with the chat and the list kept right. */
export function useMessageActions(personId: string) {
  const queries = useQueryClient();
  const change = useCallback(
    (edit: (messages: Message[], page: number) => Message[]) =>
      queries.setQueryData<InfiniteData<Page>>(chatKey(personId), (data) =>
        data && { ...data, pages: data.pages.map((p, i) => ({ ...p, messages: edit(p.messages, i) })) }
      ),
    [personId, queries]
  );
  const refreshChats = useCallback(() => queries.invalidateQueries({ queryKey: ['chats'] }), [queries]);

  const send = useCallback(
    async (body: { text?: string; postId?: string }) => {
      const sent = await api.sendMessage(personId, body);
      // A refetch already on its way wouldn't have it yet
      await queries.cancelQueries({ queryKey: chatKey(personId) });
      change((messages, page) => (page === 0 && !messages.some((m) => m._id === sent._id) ? [sent, ...messages] : messages));
      void refreshChats();
    },
    [change, personId, queries, refreshChats]
  );

  const takeBack = useCallback(
    async (id: string) => {
      await api.deleteMessage(personId, id);
      await queries.cancelQueries({ queryKey: chatKey(personId) });
      change((messages) => messages.filter((m) => m._id !== id));
      void refreshChats();
    },
    [change, personId, queries, refreshChats]
  );

  const markRead = useCallback(async () => {
    await api.readMessages(personId);
    queries.setQueryData<Chat[]>(['chats'], (chats) => chats?.map((chat) => (chat.person._id === personId ? { ...chat, unread: 0 } : chat)));
  }, [personId, queries]);

  return { send, takeBack, markRead };
}
