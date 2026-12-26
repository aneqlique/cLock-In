export type Alarm = { enabled: boolean; minutesBefore: number };

export type Audience = 'everyone' | 'friends';

export type Task = {
  _id: string;
  taskTitle: string;
  category: string;
  /** "HH:mm-HH:mm", 24-hour */
  timeRange: string;
  description?: string;
  status: 'pending' | 'completed';
  images: string[];
  setPublic: boolean;
  /** Who sees it once shared; missing on older tasks, which means everyone */
  audience?: Audience;
  song?: Song | null;
  place?: string | null;
  /** Friends who were there */
  people?: Tagged[];
  completedAt?: string;
  /** The user's local day, "YYYY-MM-DD"; older tasks only have createdAt */
  date?: string;
  /** Set when the task came from a repeating rule */
  series?: string;
  alarm?: Alarm;
  createdAt: string;
  updatedAt: string;
};

export type TaskInput = Pick<Task, 'taskTitle' | 'category' | 'timeRange'> & { description?: string; alarm?: Alarm };
export type TaskUpdate = Partial<TaskInput & Pick<Task, 'status' | 'images' | 'setPublic' | 'audience' | 'song' | 'place' | 'people' | 'completedAt' | 'date'>>;

/** Days are 1 = Monday … 7 = Sunday; endDate is "YYYY-MM-DD" or null. */
export type RepeatRule = { days: number[]; endDate: string | null };

export type Series = TaskInput & RepeatRule & { _id: string; startDate: string; skipDates: string[] };

export type Category = { key: string; name: string; color: number; icon: string };

export type NotificationSettings = {
  enabled: boolean;
  taskReminders: boolean;
  socialInteractions: boolean;
  ringtone: string;
};

export type CharacterKind = 'boy' | 'girl';

export type User = {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  profilePicture: string;
  bio?: string;
  isPrivate?: boolean;
  /** False until a new account finishes its first setup */
  onboarded?: boolean;
  /** Friends can see your status. On unless it's false. */
  shareStatus?: boolean;
  /** Not there on accounts from before the girl version */
  character?: CharacterKind;
  timeZone?: string;
  theme: 'light' | 'dark' | 'system';
  timeFormat: '12h' | '24h';
  notificationSettings: NotificationSettings;
  categories: Category[];
};

/** Someone tagged in a post */
export type Tagged = Pick<User, '_id' | 'username' | 'firstName' | 'lastName' | 'profilePicture'>;

export type Comment = {
  _id: string;
  userId: string;
  username: string;
  profilePicture: string;
  comment: string;
  createdAt: string;
};

/** One finished task inside a post of several. */
export type PostTask = Pick<Post, 'taskTitle' | 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon' | 'timeRange' | 'description' | 'images'> & {
  taskId: string;
};

/** A song from Apple's iTunes search. `start` and `length` are the part of its 30-second preview to play. */
export type Song = { title: string; artist: string; artwork: string; preview: string; link: string; start: number; length: number };

export type Post = {
  _id: string;
  userId: { _id: string; username: string; profilePicture: string } | string | null;
  /** Missing on posts of several tasks, which list them in `tasks` */
  taskId?: string;
  tasks?: PostTask[];
  audience?: Audience;
  username: string;
  profilePicture: string;
  taskTitle: string;
  category: string;
  categoryLabel?: string;
  categoryColor?: number;
  categoryIcon?: string;
  timeRange: string;
  description?: string;
  images: string[];
  /** The order you gave the photos of a post of several tasks */
  photoOrder?: string[];
  song?: Song;
  /** A name the author chose, not coordinates */
  place?: string;
  /** Friends the author tagged */
  people?: Tagged[];
  likes: number;
  likedBy: string[];
  comments: Comment[];
  createdAt: string;
};

export type FeedScope = 'everyone' | 'following' | 'friends';

export type FollowState = 'none' | 'pending' | 'accepted';

/** How you relate to someone. */
export type Relation = { following: FollowState; followsYou: FollowState; friends: boolean; blocked: boolean };

/** What others can see of an account. */
export type Person = Pick<User, '_id' | 'username' | 'firstName' | 'lastName' | 'profilePicture' | 'bio'> & {
  isPrivate?: boolean;
  relation: Relation;
};

export type PersonDetails = Person & {
  /** Only for friends who share it */
  status?: Status | null;
  canSeePosts: boolean;
  counts: { followers: number; following: number; friends: number; posts: number };
};

/** A photo of what someone was doing, for friends only. */
export type Moment = Pick<Post, '_id' | 'taskTitle' | 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon' | 'createdAt'> & {
  taskId: string;
  image: string;
  note?: string;
};

/** `streak` counts days in a row on which you both shared a moment. */
export type MomentPerson = { user: Pick<User, '_id' | 'username' | 'firstName' | 'profilePicture'>; streak: number; moments: Moment[]; status?: Status | null };

/** What someone is up to: the kind of task, never the task itself. */
export type Status = { character?: CharacterKind; category: { key: string; name: string } | null; night: boolean; allDone: boolean };

/** Something someone did that you might want to know about. */
export type Notification = {
  _id: string;
  /** follow: started following you; accepted: let you follow them; tag: tagged you in a post */
  kind: 'follow' | 'accepted' | 'like' | 'comment' | 'moment' | 'tag';
  from: Pick<User, '_id' | 'username' | 'firstName' | 'lastName' | 'profilePicture'>;
  postId?: string;
  momentId?: string;
  /** The task the post or moment is about, and its photo */
  title?: string;
  image?: string;
  /** Start of the comment */
  text?: string;
  read: boolean;
  createdAt: string;
};

/** One message in a chat. `post` is null when it's gone or you can't see it. */
export type Message = {
  _id: string;
  /** Who sent it */
  from: string;
  text: string;
  post?: { _id: string; title: string; image?: string; username: string } | null;
  createdAt: string;
};

export type Chat = { person: Person; last: Message; unread: number };
