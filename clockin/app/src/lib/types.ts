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
export type TaskUpdate = Partial<TaskInput & Pick<Task, 'status' | 'images' | 'setPublic' | 'audience' | 'completedAt'>>;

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

export type User = {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  profilePicture: string;
  bio?: string;
  isPrivate?: boolean;
  theme: 'light' | 'dark' | 'system';
  timeFormat: '12h' | '24h';
  notificationSettings: NotificationSettings;
  categories: Category[];
};

export type Comment = {
  _id: string;
  userId: string;
  username: string;
  profilePicture: string;
  comment: string;
  createdAt: string;
};

/** One finished task inside a post of several. */
export type PostTask = Pick<Post, 'taskTitle' | 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon' | 'timeRange' | 'images'> & {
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
  song?: Song;
  /** A name the author chose, not coordinates */
  place?: string;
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
  canSeePosts: boolean;
  counts: { followers: number; following: number; friends: number; posts: number };
};
