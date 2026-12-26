<h1 align="center">cLock-In</h1>

<p align="center">
  <img src="./ClockIn.png" alt="cLock-In logo" width="160"/>
</p>

<p align="center">
  <b>Part clock, part agenda, part diary.</b><br/>
  Plan your day on a 24-hour clock, journal what you finished, and share the moments that matter.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-Express%205-339933?logo=node.js&logoColor=white" alt="Node.js + Express" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Cloudinary-Images-3448C5?logo=cloudinary&logoColor=white" alt="Cloudinary" />
  <img src="https://img.shields.io/badge/License-ISC-lightgrey" alt="ISC License" />
</p>

---

## About

**cLock-In** turns your daily routine into an interactive, visual schedule. Inspired by the "unemployed clock" from the K-drama *Love Next Door*, it places every task for the day on a single 24-hour dial, so you can see at a glance how your time is spent and what's happening right now.

When you finish a task, it becomes a **journal entry** you can enrich with photos and notes. If you're proud of it, share it to the **Feed**, where others can like and comment.

cLock-In is a **React Native (Expo)** app written in TypeScript, backed by a **Node.js / Express** REST API, **MongoDB Atlas** for data and **Cloudinary** for image storage.

> The app was first built in Flutter and later rebuilt in React Native with a new look. The app is in `clockin/app` and its server in `clockin/backend`. The original is still in the git history.

---

## Mission & vision

### Mission
To help people **own their time** by making a day's plan something you can *see*, not just a list you scroll. cLock-In combines planning, reflection and gentle accountability in one calm, beautiful place, so staying on track feels rewarding instead of stressful.

### Vision
A world where everyday routines feel **intentional and shareable**: where a student, a freelancer or a busy parent can glance at one clock, know exactly where their day stands, look back on what they achieved, and celebrate small wins with the people who keep them motivated.

### Core values
- **Clarity over clutter.** One dial, one glance, no noise.
- **Reflection, not just productivity.** Finished tasks become memories, not checkboxes.
- **Encouragement over pressure.** Progress is shared and celebrated, never shamed.
- **Your day, your way.** Custom categories, themes and time formats adapt to you.

---

## Features

### 🕒 The 24-hour Clock
- **Visual day planner.** Every task is a colored arc on a 24-hour dial, marked with its category icon.
- **A clock with a face.** The cLock-In creature lives in the middle of the dial, and the hands on its nose show the real time. It takes the color of what you're doing now; between tasks it's beige by day, deeper in the evening, dark at night, and pale olive when everything is done. Or give it one color for good in Settings. Prefer it plain? Switch to the **classic** dial.
- **"Right now" card.** In the same color as the clock. Shows the current task, the time left, a **Mark done** button and a camera button to **add photos while you're at it**, or your free time and what's next.
- **"Did you finish this?"** When a task's time is over and it isn't marked done, the app asks, and a notification can too. Marking a task done before it starts asks first.
- **From earlier days.** Tasks you left unfinished in the last two weeks wait below today's list. Mark one done on the day it was planned for, move it to a free time today, or let it go.
- **Tap an arc to edit it.** The dial and the task list stay in sync.
- **Daily progress.** A greeting, today's date, and a "3 of 5 done" progress bar.
- **Smart task list.**
  - Swipe right to complete, swipe left to delete.
  - The task happening now is highlighted.
  - Hide finished tasks to clear the dial, and show them again from the list.
- **Auto-reset at midnight.** Tasks belong to their own day and leave the clock automatically at midnight. Overnight tasks stay until they end.
- **Repeating tasks.** Repeat every day, on weekdays or on any days you pick, with an optional end date. Each day keeps its own status, photos and journal entry. Edit or delete just one day, or this and future days.
- **Steps.** If you turn it on, iPhones show today's steps under the clock, and each day's in the Journal and Your week. The count stays on your phone.
- **Overlap protection.** New tasks can't double-book a time slot, and repeating tasks can't clash with each other.

### Tasks
- Title, category, start/end time (tap-to-pick time pickers), notes and an optional **reminder**: a notification on your phone 5, 10, 30 or 60 minutes before the task ends.
- Changing the start time automatically shifts the end time to keep the task's duration.
- Overnight tasks are supported ("ends tomorrow").

### Custom categories
- Comes with **School, Work, Self and House**, and 12 more to pick from, such as Gym, Reading and Travel. Or make your own, up to 12 in total.
- Pick from **3 colors** (brown, dark green and olive) and **16 icons**. Rename, recolor and reorder categories at any time.
- Renaming or recoloring updates every task instantly, without editing the tasks.
- Deleting a category asks where to move its tasks, so nothing is ever lost.

### Journal
- Every completed task becomes a **journal entry**, grouped by the day you finished it.
- **Your week.** See how much time went to each category and each day, and how that compares with the week before. Tap a day to see only that one, and again for the whole week. It counts the planned time of finished tasks.
- **Swipeable week view** with dots on days that have entries, plus a **month view** where each day shows its latest photo or category. Tap a day to see its entries.
- **Search across all entries** by title, category, notes, time or date.
- Add up to **10 photos per entry** (stored on Cloudinary), edit details, or delete. Photos are shrunk and stripped of location data before they are uploaded.
- **Edit** photos before they're uploaded: crop to a shape with pinch and drag, flip, turn, or straighten them by the degree.
- **Log a late task.** Tap the plus on any past day to add something you finished then.
- **Change the order** of photos any time, also after saving or posting: hold one and drag it.
- Give an entry a **song** and a **place**. They come along when you share it.
- **Share** any entry with everyone or just friends, or keep it to yourself.

### Feed
- **One post, several tasks.** Pick finished tasks from the same day and they become one post with all their photos, notes, categories and times. The task whose photo is showing moves to the top of the list with its notes.
- **Choose who sees each post:** everyone, friends or only you.
- **Add a song** from Apple's iTunes search and pick the 5, 10, 15 or 30 seconds to play. It plays while the post is on screen, with a **mute button** the app remembers.
- **Add a place** by typing it, or pick a suggested name for where you are. Only the name is saved, never coordinates.
- **Tag up to 10 friends** who were with you. They're told, and can take their own tag off.
- **Share button:** send any post you can see to a friend, or turn your own into a picture.
- A social timeline of shared journal entries. Filter it by **Everyone**, **Following** or **Friends**.
- Photos sit **side by side, each in its own shape**: slide to see the rest, or tap for a full-screen, pinch-to-zoom viewer.
- **Double-tap to like**, with an animated heart, and like counts.
- **Tap a tab again** to go back to the top of the page and refresh it.
- **Comments**, in a sheet that opens over the feed.

### Moments
- **Show friends what you're doing right now.** Tap send on the "Right now" card and take the photo. It goes out after 5 seconds, so there's time to undo it. Hold the button instead to add a short note or pick a photo from your library. The photo is also kept in the task's journal entry.
- Only **friends** see moments, for 7 days, in a row on top of the Feed. There's no daily limit.
- Swipe left or right through a friend's moments, then on to the next friend's.
- **Streaks** count the days in a row on which you and a friend both shared one.

### Messages
- One chat per friend, opened from their profile or from the chat button on the Feed. A red dot shows when something new is waiting.
- Send text or a post. A post only opens for people its author shared it with.
- **Unsend** your own messages by holding them.
- Only friends can write to each other, and blocking someone hides the chat for both.

### Pictures for your story
- Turn a finished task, a post or **your whole day** into a picture, with your photo, your character and the clock.
- Seven templates: a **Card**, a dotted **List**, words along the **Side**, the time in **Big** numbers, and three built around the 24-hour clock: small **Clocks** beside each task, words along the **Edge** of a big dial, or the time inside a **Ring**. Your character can be shown or left out.
- **Story** (1080 × 1920) or a see-through **sticker**, in five colors.
- **Save** it to your phone's photos, or **share** it to Instagram or any other app.
- Your day only shows icons and colors, never the names of your tasks.

### Your character
- A small 3D plushie with the cLock-In face, **dressed for what you're doing right now**. Open it with the button at the top left of the Clock. It breathes, waves when you tap it, and hops when you finish something.
- **Girl or boy.** Pick one when you set up your account, and switch any time in Settings.
- **18 outfits each.** Every ready-made category has its own, from School and Work to Travel and Gaming. Categories you make yourself share the Free time look, and there are pajamas for the night and a party hat for when the whole day is done.
- **Friends** see your character on your profile and next to your photo in the Moments row. They see the kind of task ("Working"), **never its name**, and you can turn this off in Settings.

### Home screen widgets
- Five separate widgets for **iPhone and Android**: a **sticky-note to-do list**, the **cute clock** with your day on it, a **digital clock** with your current task and list, the **latest moment** from a friend, and **you and your friends** as characters.
- The friends widget shows one friend at a time, or a grid once you have four or more. Tap to open a profile, or tap the arrow to see more friends without opening the app.
- They update when you use the app, and now and then in the background. On iPhone, the clock's hand also moves by itself.
- Logging out clears them.

### Friends
- **Find people** by name or username, and open their profile.
- **Follow** public accounts right away. Private accounts get a **follow request** to accept or decline.
- When two people follow each other, they become **friends**.
- Remove a follower, or **block** someone to hide you from each other everywhere.

### Notifications
- A **bell** on the Clock and the Feed opens your notifications, with **All**, **Tasks** and **People** filters.
- **Your tasks** come first: the ones ending soon (if you set a reminder) and the ones whose time is up. Mark them done right there, or tap one to open the Clock.
- **People:** follow requests, new followers, likes, comments, tags and friends' moments. Tap one to open what it's about.
- A red dot on the tab shows when something new is waiting.

### Profile & settings
- **A short setup for new accounts:** photo and bio, a girl or boy character, categories, clock style and reminders. It can be skipped.
- Your profile shows your photo, name, bio, and quick stats, and your posts. A **Tagged** tab appears once a friend tags you. Entries are for your eyes only until you share them, and stay in your Journal.
- A separate **Settings** page, opened from the gear icon on your profile.
- **Public or private account.** Only followers you approve can see a private account's posts.
- **Light, Dark or System theme**, applied instantly and synced to your account.
- **12-hour or 24-hour time**, applied everywhere: dial, cards, journal, feed and time pickers.
- **Cute or classic clock**, saved on your phone.
- Notification preferences and ringtone.
- Stays signed in between launches, with the session kept in the phone's secure storage.

### Safety and your data
- **Report** a post, comment, moment, message or account. The person who runs the server reads reports with `npm run reports`, and can take things down or suspend an account.
- **Forgot your password?** Get a code by email and choose a new one. You're logged out everywhere else.
- **Delete your account** in Settings, with everything in it, after entering your password.
- **Privacy and rules** in plain words, in Settings and before signing up, and a **Send feedback** button.
- If the app crashes, it tells the server what went wrong, without saying whose phone it was. No outside service is involved.
- Limits on sign-ups, uploads, reports and requests, and an optional **invite code** for new accounts.

### Design
- Big rounded panels, circle buttons and soft paper grain, on a calm **white / beige / black** palette, with brown, dark green and olive as the only colors.
- Springy buttons, light haptics, skeleton loading states and friendly empty states.
- Uses the **Fustat** typeface throughout.
- Built with accessibility in mind: readable contrast in both themes, large tap targets and screen-reader labels.

---

## How it works

```
 Plan                      Do                         Reflect                  Share
┌──────────────┐   ┌───────────────────────┐   ┌───────────────────┐   ┌──────────────────┐
│ Add tasks to │ → │ Follow the live hand; │ → │ Completed tasks   │ → │ Post to the Feed │
│ the 24h dial │   │ mark tasks done       │   │ become journal    │   │ for likes and    │
│ by category  │   │ (swipe or tap)        │   │ entries + photos  │   │ comments         │
└──────────────┘   └───────────────────────┘   └───────────────────┘   └──────────────────┘
```

---

## Tech stack

<details open>
<summary><b>Mobile app (React Native)</b></summary>

| Area | Package |
|---|---|
| Framework | React Native 0.88, React 19, Expo SDK 58 |
| Language | TypeScript (strict) |
| Navigation | `expo-router` (file-based routes) |
| Server data | `@tanstack/react-query` (caching, optimistic updates) |
| Animation & gestures | `react-native-reanimated`, `react-native-gesture-handler`, `expo-haptics` |
| Drawing | `react-native-svg` (the dial and the creature) |
| Widgets | `expo-widgets`, `@expo/ui`, `expo-background-task` |
| Reminders | `expo-notifications` (scheduled on the device) |
| Photos | `expo-image`, `expo-image-picker`, `expo-image-manipulator` |
| Pictures to share | `react-native-view-shot`, `react-native-share`, `expo-media-library` |
| Storage | `expo-secure-store` (session), `@react-native-async-storage/async-storage` (preferences) |
| Typography & icons | Fustat (`@expo-google-fonts/fustat`), Material Icons |
| Tests | `jest-expo` |

</details>

<details open>
<summary><b>Backend (Node.js API)</b></summary>

| Area | Package |
|---|---|
| Runtime / framework | Node.js, Express 5 |
| Database | MongoDB Atlas via Mongoose 8 |
| Auth | `jsonwebtoken` (JWT, 7-day expiry), `bcryptjs` password hashing |
| File uploads | `multer` (memory storage, 5 MB / image, max 10) |
| Image hosting | Cloudinary |
| Rate limiting | `express-rate-limit` |
| Email | `nodemailer` (codes for forgotten passwords) |
| Config | `dotenv` |
| Tests | `node:test`, `supertest`, `mongodb-memory-server` |
| Dev tooling | `nodemon` |

</details>

---

## Architecture

```
┌──────────────────────────────┐            JSON             ┌──────────────────────────────┐
│    React Native app (Expo)   │  ── Bearer JWT ──────────▶  │      Express REST API        │
│                              │                             │                              │
│  Clock · Journal · Feed ·    │  ◀──────────────────────    │  /api/users   /api/tasks     │
│  Profile · Settings          │                             │  /api/series  /api/posts     │
│                              │                             │  /api/people  /api/messages  │
│  React Query cache           │                             │                              │
│  Reminders on the device     │                             │  Mongoose models:            │
└──────────────────────────────┘                             │  User · Task · Series · Post │
                                                             └───────┬──────────────┬───────┘
                                                                     │              │
                                                            ┌────────▼─────┐  ┌─────▼────────┐
                                                            │ MongoDB Atlas│  │  Cloudinary  │
                                                            │   (data)     │  │   (images)   │
                                                            └──────────────┘  └──────────────┘
```

- **Data model:**
  - **User:** profile, privacy, theme, time format, notification settings and custom categories.
  - **Task:** title, day, category key, time range, status, photos, public flag and reminder.
  - **Series:** the rule behind a repeating task: its days, start and end dates, and skipped days.
  - **Notification:** what someone did, to which post or moment, and whether it was read. Removed after 60 days.
  - **Message:** one message between two friends: text, a post or both.
  - **Report** and **Feedback:** what people flagged or wrote to us, and errors from the app.
  - **PasswordReset:** a scrambled code that works for 15 minutes.
  - **Follow** and **Block:** who follows, asked to follow or blocked whom.
  - **Post:** a public copy of a shared task, plus likes and comments.
- **Sharing:** setting a task as public creates or updates its Post, including a snapshot of the category's name, color and icon so every viewer sees it correctly.

---

## Getting started

### Prerequisites
- **Node.js** 22.13+, 24.3+ or 26+, and npm.
- **Xcode** for iOS, and/or **Android Studio** (Android SDK and an emulator) for Android.
- A **MongoDB Atlas** cluster (the free tier is fine).
- A **Cloudinary** account (the free tier is fine).

### 1. Clone
```bash
git clone https://github.com/aneqlique/cLock-In.git
cd cLock-In
```

### 2. Run the backend
```bash
cd clockin/backend
cp .env.example .env      # then fill in the values
npm install
npm run dev               # nodemon; or `npm start`
```
You should see `Server running on port 8000` and `MongoDB connected (Atlas)`.

> **macOS tip:** port 5000 is taken by the AirPlay Receiver. Use `PORT=8000`.

Optional settings in `.env`:

| Setting | What it does |
|---|---|
| `INVITE_CODE` | Only people with this code can sign up |
| `SMTP_URL`, `MAIL_FROM` | Your email service, for forgotten passwords |
| `TRUST_PROXY` | Set to `1` on most hosts, so limits count each person instead of everyone together |

Looking after it:
```bash
npm run backup            # saves the database to backups/, and keeps the newest 8
npm run reports           # what people reported or wrote, and errors from the app
```

### 3. Run the mobile app
In a second terminal:
```bash
cd clockin/app
npm install
npx expo run:ios          # or: npx expo run:android
```
The first run builds the native app, which takes a few minutes. After that, `npx expo start` is enough unless you add a native package. The app has mostly been tested on iPhone so far.

To add a button that opens Instagram's story screen directly on iPhone, create a free app at [developers.facebook.com](https://developers.facebook.com), copy `clockin/app/.env.example` to `.env` and set `EXPO_PUBLIC_META_APP_ID`. Without it, Instagram is still in the phone's own share list.

### 4. Run the tests
```bash
cd clockin/backend && npm test                     # API tests, on a temporary in-memory database
cd clockin/app && npm test && npm run typecheck    # date, repeat and reminder rules, and types
```

---

## Roadmap

### Done
- [x] Repeating tasks and on-device reminders
- [x] Profile page, settings page and private accounts
- [x] Security hardening: ownership checks, rate limiting and secure session storage
- [x] API tests
- [x] Rebuild in React Native with a new look
- [x] Friends: follows, requests, feed filters and blocking
- [x] Photos during a task, posts with several tasks, and choosing who sees each post
- [x] Songs and places on posts
- [x] Moments and streaks
- [x] Separate widgets for iPhone and Android
- [x] Month view in the Journal, and check-ins for tasks whose time is over
- [x] Unfinished tasks from earlier days, and a weekly overview
- [x] Notifications page, setup for new accounts and swipeable moments
- [x] A 3D character that dresses for the current task
- [x] Notifications tab with task alerts
- [x] Messages between friends
- [x] Tagging friends, and a share button on posts
- [x] Pictures for Instagram stories, and saving them to the phone
- [x] Clock colors, a photo editor, steps, and logging late tasks
- [x] Reports, password reset, account deletion, a privacy page and invite codes

### Next
- [ ] A beta test, with the backend online
- [ ] Push notifications for likes and comments
- [ ] Release signing for app-store builds

---

## Contributing

Contributions, ideas and bug reports are welcome!

1. Fork the repository and create a branch: `git checkout -b feature/my-feature`
2. Make your changes, then run `npm test` in `clockin/backend`, and `npm test` and `npm run typecheck` in `clockin/app`.
3. Commit with a clear message and open a Pull Request describing what changed and why.

Please never commit `.env` files or real credentials.

---

## License

Distributed under the **ISC License**.

---

## Acknowledgments

- Inspired by the "unemployed clock" from the K-drama ***Love Next Door***.
- Built with [React Native](https://reactnative.dev), [Expo](https://expo.dev), [Express](https://expressjs.com), [MongoDB Atlas](https://www.mongodb.com/atlas) and [Cloudinary](https://cloudinary.com).

<p align="center"><b>Here we cLock In! ⏰</b></p>
