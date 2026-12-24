import type { UseQueryResult } from '@tanstack/react-query';
import { errorMessage } from '@/api';
import { EmptyState, Skeleton } from '@/components/feedback';
import type { Person } from '@/lib/types';
import type { Connection } from './people';
import { PersonRow } from './PersonRow';

export const CONNECTIONS: { value: Connection; label: string }[] = [
  { value: 'friends', label: 'Friends' },
  { value: 'following', label: 'Following' },
  { value: 'followers', label: 'Followers' },
];

export const isConnection = (value: unknown): value is Connection => CONNECTIONS.some((o) => o.value === value);

type Empty = Parameters<typeof EmptyState>[0];

export const MY_EMPTY: Record<Connection, Empty> = {
  friends: { icon: 'favorite-border', title: 'No friends yet', message: 'When you and someone follow each other, you become friends.' },
  following: { icon: 'person-search', title: "You aren't following anyone", message: 'Search for someone above to follow them.' },
  followers: { icon: 'people-outline', title: 'No followers yet', message: 'People who follow you show up here.' },
};

/** People from a query, with its loading, error and empty states. */
export function PeopleList({ query, empty }: { query: UseQueryResult<Person[]>; empty: Empty }) {
  if (query.isPending) return [0, 1, 2].map((i) => <Skeleton key={i} height={74} />);
  if (query.isError) {
    return (
      <EmptyState icon="cloud-off" title="Couldn't load this list" message={errorMessage(query.error)} actionLabel="Try again" onAction={() => void query.refetch()} />
    );
  }
  if (!query.data.length) return <EmptyState {...empty} />;
  return query.data.map((p) => <PersonRow key={p._id} person={p} />);
}
