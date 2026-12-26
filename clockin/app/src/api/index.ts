import { preparePhoto } from '@/lib/photos';
import type { Audience, Chat, Comment, FeedScope, Message, Moment, MomentPerson, Notification, Person, PersonDetails, Post, Relation, RepeatRule, Series, Song, Tagged, Task, TaskInput, TaskUpdate, User } from '@/lib/types';
import { request } from './client';

export { ApiError, errorMessage } from './client';

export type RegisterInput = Pick<User, 'firstName' | 'lastName' | 'email' | 'username'> & { password: string; inviteCode?: string };

export type ReportReason = 'spam' | 'bullying' | 'sexual' | 'violence' | 'self-harm' | 'other';
export type ReportTarget = { kind: 'post' | 'moment' | 'message' | 'person'; id: string } | { kind: 'comment'; id: string; postId: string };
export type UserUpdate = Partial<Omit<User, '_id'>>;

/** null takes the song or place off */
export type PostExtras = { song: Song | null; place: string | null; people: Tagged[] };
export type PostUpdate = Partial<{ taskIds: string[]; timeZone: string; caption: string; audience: Audience; photoOrder: string[] } & PostExtras>;

/** The server only wants the ids of tagged friends. */
const withIds = <T extends { people?: Tagged[] }>({ people, ...rest }: T) => ({ ...rest, ...(people && { people: people.map((p) => p._id) }) });

export const api = {
  register: (input: RegisterInput) => request<User>('POST', '/users', input),
  login: (username: string, password: string) =>
    request<{ token: string }>('POST', '/users/login', { username, password }),
  me: () => request<User>('GET', '/users/me'),
  signUpInfo: () => request<{ inviteOnly: boolean }>('GET', '/users/sign-up'),
  /** Emails a code to choose a new password */
  forgotPassword: (email: string) => request<{ message: string }>('POST', '/users/forgot', { email }),
  resetPassword: (body: { email: string; code: string; password: string }) => request<{ username: string }>('POST', '/users/reset', body),
  deleteAccount: (id: string, password: string) => request<{ message: string }>('DELETE', `/users/${id}`, { password }),
  report: (body: ReportTarget & { reason: ReportReason }) => request<{ message: string }>('POST', '/reports', body),
  sendFeedback: (text: string, app: string) => request<{ message: string }>('POST', '/reports/feedback', { text, app }),
  sendCrash: (body: { text: string; stack?: string; app: string }) => request<{ message: string }>('POST', '/reports/crash', body),
  updateUser: (id: string, updates: UserUpdate) => request<User>('PUT', `/users/${id}`, updates),

  /** Also creates that day's repeating tasks. Returns all of the user's tasks. */
  tasks: (date: string) => request<{ tasks: Task[] }>('GET', `/tasks?date=${date}`).then((r) => r.tasks),
  createTask: (input: TaskInput & { date: string } & Partial<Pick<Task, 'status' | 'completedAt' | 'images'>>) => request<Task>('POST', '/tasks', input),
  /** A new `date` moves the task there; a repeating one stops being part of its repeat. */
  updateTask: (id: string, updates: TaskUpdate) => request<Task>('PUT', `/tasks/${id}`, withIds(updates)),
  /** For a repeating task this deletes only that day. */
  deleteTask: (id: string) => request<void>('DELETE', `/tasks/${id}`),

  series: () => request<{ series: Series[] }>('GET', '/series').then((r) => r.series),
  /** With taskId, that existing task becomes the first day. `task` is null when startDate isn't a repeat day. */
  createSeries: (input: TaskInput & RepeatRule & { startDate: string; taskId?: string }) =>
    request<{ series: Series; task: Task | null }>('POST', '/series', input),
  /** Changes future days, plus the task in taskId. */
  updateSeries: (id: string, updates: Partial<TaskInput & RepeatRule> & { taskId?: string }) =>
    request<{ series: Series; task: Task | null }>('PUT', `/series/${id}`, updates),
  /** Stops repeating. Existing days are kept, except deleteTaskId. */
  deleteSeries: (id: string, deleteTaskId?: string) =>
    request<void>('DELETE', `/series/${id}${deleteTaskId ? `?taskId=${deleteTaskId}` : ''}`),

  feed: (scope: FeedScope) => request<Post[]>('GET', `/posts?scope=${scope}`),
  postsOf: (userId: string) => request<Post[]>('GET', `/posts?userId=${userId}`),
  tagged: () => request<Post[]>('GET', '/posts?tagged=me'),
  post: (id: string) => request<Post>('GET', `/posts/${id}`),
  /** Takes your own tag off someone's post */
  removeMyTag: (postId: string) => request<{ message: string }>('DELETE', `/posts/${postId}/tag`),
  toggleLike: (postId: string) =>
    request<{ likes: number; likedBy: string[] }>('POST', `/posts/${postId}/like`),
  comments: (postId: string) => request<Comment[]>('GET', `/posts/${postId}/comments`),
  addComment: (postId: string, comment: string) =>
    request<{ comments: Comment[] }>('POST', `/posts/${postId}/comment`, { comment }),

  /** One post with several finished tasks from the same day, in this time zone */
  createPost: (body: { taskIds: string[]; timeZone: string; caption: string; audience: Audience; photoOrder?: string[] } & PostExtras) => request<Post>('POST', '/posts/group', withIds(body)),
  updatePost: (id: string, body: PostUpdate) => request<Post>('PUT', `/posts/${id}`, withIds(body)),
  deletePost: (id: string) => request<{ message: string }>('DELETE', `/posts/${id}`),

  /** `date` is the local day, for streaks. */
  moments: (date: string) => request<MomentPerson[]>('GET', `/moments?date=${date}`),
  shareMoment: (body: { taskId: string; image: string; note: string; date: string }) => request<Moment>('POST', '/moments', body),
  deleteMoment: (id: string) => request<{ message: string }>('DELETE', `/moments/${id}`),

  chats: () => request<Chat[]>('GET', '/messages'),
  /** Newest first. `before` is the oldest message you already have. */
  messages: (personId: string, before?: string) =>
    request<{ messages: Message[]; more: boolean }>('GET', `/messages/${personId}${before ? `?before=${before}` : ''}`),
  sendMessage: (personId: string, body: { text?: string; postId?: string }) => request<Message>('POST', `/messages/${personId}`, body),
  readMessages: (personId: string) => request<{ message: string }>('POST', `/messages/${personId}/read`),
  deleteMessage: (personId: string, id: string) => request<{ message: string }>('DELETE', `/messages/${personId}/${id}`),

  notifications: () => request<Notification[]>('GET', '/notifications'),
  readNotifications: () => request<{ message: string }>('POST', '/notifications/read'),

  searchPeople: (q: string) => request<Person[]>('GET', `/people?q=${encodeURIComponent(q)}`),
  person: (id: string) => request<PersonDetails>('GET', `/people/${id}`),
  connections: (id: string, kind: 'friends' | 'following' | 'followers') => request<Person[]>('GET', `/people/${id}/${kind}`),
  followRequests: () => request<Person[]>('GET', '/people/requests'),
  blockedPeople: () => request<Person[]>('GET', '/people/blocked'),
  /** Follows a public account, or asks to follow a private one. */
  follow: (id: string) => request<{ relation: Relation }>('POST', `/people/${id}/follow`),
  /** Also cancels a request. */
  unfollow: (id: string) => request<{ relation: Relation }>('DELETE', `/people/${id}/follow`),
  acceptRequest: (id: string) => request<{ relation: Relation }>('POST', `/people/${id}/accept`),
  /** Also declines a request. */
  removeFollower: (id: string) => request<{ relation: Relation }>('DELETE', `/people/${id}/follower`),
  block: (id: string) => request<{ relation: Relation }>('POST', `/people/${id}/block`),
  unblock: (id: string) => request<{ relation: Relation }>('DELETE', `/people/${id}/block`),

  /** Uploads up to 10 picked photos and returns their web URLs in order. `maxSize` is the longest side in pixels. */
  uploadImages: async (images: { uri: string }[], maxSize = 1600) => {
    const form = new FormData();
    // Expo's fetch only sends real files, not React Native's { uri } objects.
    for (const { uri } of images) form.append('images', (await preparePhoto(uri, maxSize)) as unknown as Blob);
    return request<{ images: string[] }>('POST', '/upload', form).then((r) => r.images);
  },
};
