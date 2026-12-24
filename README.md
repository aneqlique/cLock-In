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

## Table of contents

- [About](#about)
- [Mission & vision](#mission--vision)
- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Acknowledgments](#acknowledgments)

---

## About

**cLock-In** turns your daily routine into an interactive, visual schedule. Inspired by the "unemployed clock" from the K-drama *Love Next Door*, it places every task for the day on a single 24-hour dial, so you can see at a glance how your time is spent and what's happening right now.

When you finish a task, it becomes a **journal entry** you can enrich with photos and notes. If you're proud of it, share it to the **Feed**, where others can like and comment.

cLock-In is a **React Native (Expo)** app written in TypeScript, backed by a **Node.js / Express** REST API, **MongoDB Atlas** for data and **Cloudinary** for image storage.

> The app was first built in Flutter and later rebuilt in React Native with a new look. The original is still in `clockin/mobile` for reference; new work happens in `clockin/app`.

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
- **Visual day planner.** Every task is a colored arc on a 24-hour dial, marked with its title or category icon.
- **A clock with a face.** The cLock-In creature lives in the middle of the dial, and the hands on its nose show the real time. It's sand by day, blue in the evening and dark at night, and turns green when everything is done. Prefer it plain? Switch to the **classic** dial.
- **"Right now" card.** Shows the current task, the time left, a **Mark done** button and a camera button to **add photos while you're at it**, or your free time and what's next.
- **Tap an arc to edit it.** The dial and the task list stay in sync.
- **Daily progress.** A greeting, today's date, and a "3 of 5 done" progress bar.
- **Smart task list.**
  - Swipe right to complete, swipe left to delete.
  - The task happening now is highlighted.
  - Hide finished tasks to clear the dial.
- **Auto-reset at midnight.** Tasks belong to their own day and leave the clock automatically at midnight. Overnight tasks stay until they end.
- **Repeating tasks.** Repeat every day, on weekdays or on any days you pick, with an optional end date. Each day keeps its own status, photos and journal entry. Edit or delete just one day, or this and future days.
- **Overlap protection.** New tasks can't double-book a time slot, and repeating tasks can't clash with each other.

### ✍️ Tasks
- Title, category, start/end time (tap-to-pick time pickers), notes and an optional **reminder**: a notification on your phone 5, 10, 30 or 60 minutes before the task ends.
- Changing the start time automatically shifts the end time to keep the task's duration.
- Overnight tasks are supported ("ends tomorrow").

### 🏷️ Custom categories
- Comes with **School, Work, Self and House**. Add your own, up to 12 in total.
- Pick from **8 muted color tints** and **16 icons**. Rename, recolor and reorder categories at any time.
- Renaming or recoloring updates every task instantly, without editing the tasks.
- Deleting a category asks where to move its tasks, so nothing is ever lost.

### 📔 Journal
- Every completed task becomes a **journal entry**, grouped by the day you finished it.
- **Swipeable week view** with dots on days that have entries, plus a calendar picker for any date.
- **Search across all entries** by title, category, notes, time or date.
- Add up to **10 photos per entry** (stored on Cloudinary), edit details, or delete. Photos are shrunk and stripped of location data before they are uploaded.
- **Share** any entry with everyone or just friends, or keep it to yourself.

### 💬 Feed
- **One post, several tasks.** Pick finished tasks and they become one post with all their photos, categories and times.
- **Choose who sees each post:** everyone, friends or only you.
- **Add a song** from Apple's iTunes search and pick the 5, 10, 15 or 30 seconds to play. It plays while the post is on screen, with a **mute button** the app remembers.
- **Add a place** by typing it, or pick a suggested name for where you are. Only the name is saved, never coordinates.
- A social timeline of shared journal entries. Filter it by **Everyone**, **Following** or **Friends**.
- Photo carousels with a full-screen, pinch-to-zoom viewer.
- **Double-tap to like**, with an animated heart, and like counts.
- **Comments**, in a sheet that opens over the feed.

### 🤝 Friends
- **Find people** by name or username, and open their profile.
- **Follow** public accounts right away. Private accounts get a **follow request** to accept or decline.
- When two people follow each other, they become **friends**.
- Remove a follower, or **block** someone to hide you from each other everywhere.

### 👤 Profile & settings
- Your profile shows your photo, name, bio, and quick stats, with a **Shared** tab and an **Only mine** tab for entries nobody else can see.
- A separate **Settings** page, opened from the gear icon.
- **Public or private account.** Only followers you approve can see a private account's posts.
- **Light, Dark or System theme**, applied instantly and synced to your account.
- **12-hour or 24-hour time**, applied everywhere: dial, cards, journal, feed and time pickers.
- **Cute or classic clock**, saved on your phone.
- Notification preferences and ringtone.
- Stays signed in between launches, with the session kept in the phone's secure storage.

### 🎨 Design
- Big rounded panels, circle buttons and soft paper grain, on a calm **cream / black / grey** palette with muted category tints.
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
| Reminders | `expo-notifications` (scheduled on the device) |
| Photos | `expo-image`, `expo-image-picker`, `expo-image-manipulator` |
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
│                              │                             │  /api/people  /api/upload    │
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
cp .env.example .env      # then fill in the values (see Configuration)
npm install
npm run dev               # nodemon; or `npm start`
```
You should see `Server running on port 8000` and `MongoDB connected (Atlas)`.

> **macOS tip:** port 5000 is taken by the AirPlay Receiver. Use `PORT=8000`.

### 3. Run the mobile app
In a second terminal:
```bash
cd clockin/app
npm install
npx expo run:ios          # or: npx expo run:android
```
The first run builds the native app, which takes a few minutes. After that, `npx expo start` is enough unless you add a native package. The app has mostly been tested on iPhone so far.

### 4. Run the tests
```bash
cd clockin/backend && npm test                     # API tests, on a temporary in-memory database
cd clockin/app && npm test && npm run typecheck    # date, repeat and reminder rules, and types
```

---

## Configuration

### Backend: `clockin/backend/.env`
| Variable | Description | Example |
|---|---|---|
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.xxxx.mongodb.net/clockin` |
| `JWT_SECRET` | Long random string used to sign tokens | output of `openssl rand -hex 64` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `my-cloud` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | — |
| `PORT` | Port for the API | `8000` |
| `DNS_SERVERS` | Optional; set it if connecting to Atlas fails with a `querySrv` error | `8.8.8.8,1.1.1.1` |
| `NODE_ENV` | Optional; `development` adds error details to upload errors | `development` |

### Mobile: `clockin/app/.env` (optional)
| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_URL` | Address of the API server, **without** `/api` |

You usually don't need this file. In development, the app looks for the API on port 8000 of the computer running Expo. Set the variable if your API runs somewhere else, for example `http://10.0.2.2:8000` if an Android emulator can't find it.

> `EXPO_PUBLIC_` values are bundled into the app, so **never put secrets in the mobile `.env`**. Both `.env` files are gitignored; only the `.env.example` templates are committed.

---

## API reference

All endpoints are prefixed with `/api`. 🔒 means the request needs an `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/users` | Register a new user |
| `POST` | `/users/login` | Log in; returns a JWT |
| `GET` | `/users/me` 🔒 | Get the logged-in user's account |
| `PUT` | `/users/:id` 🔒 | Update your own profile, theme, time format, categories or notification settings |
| `DELETE` | `/users/:id` 🔒 | Delete your own account with its tasks and posts |
| `GET` | `/tasks` 🔒 | Get the current user's tasks |
| `POST` | `/tasks` 🔒 | Create a task |
| `PUT` | `/tasks/:id` 🔒 | Update a task; setting `setPublic` creates or removes its post |
| `DELETE` | `/tasks/:id` 🔒 | Delete a task and its post |
| `GET` | `/tasks?date=YYYY-MM-DD` 🔒 | Same, after creating that day's repeating tasks |
| `GET` | `/series` 🔒 | Get your repeating rules |
| `POST` | `/series` 🔒 | Start a repeating task (`days` 1–7 from Monday, `startDate`, optional `endDate` and `taskId`) |
| `PUT` | `/series/:id` 🔒 | Change future days, plus the task in `taskId` |
| `DELETE` | `/series/:id` 🔒 | Stop repeating; `?taskId=` also deletes that day's task |
| `POST` | `/upload` 🔒 | Upload up to 10 images (multipart field `images`); returns Cloudinary URLs |
| `GET` | `/posts` 🔒 | Get the feed, newest first; `?userId=` returns one person's posts, and `?scope=following` or `friends` narrows the feed. Posts you may not see are left out |
| `POST` | `/posts` 🔒 | Create, update or remove a post for a task |
| `POST` | `/posts/:postId/like` 🔒 | Like or unlike a post |
| `POST` | `/posts/:postId/comment` 🔒 | Add a comment |
| `GET` | `/posts/:postId/comments` 🔒 | Get a post's comments |
| `POST` | `/posts/group` 🔒 | Post several finished tasks together (`taskIds`, `caption`, `audience`, `song`, `place`) |
| `PUT` / `DELETE` | `/posts/:postId` 🔒 | Change who sees your post, its song and its place (and a group post's caption and tasks), or take it down |
| `GET` | `/people?q=` 🔒 | Search people by name or username (2+ letters) |
| `GET` | `/people/:id` 🔒 | A person's profile, numbers and how you relate to them |
| `GET` | `/people/:id/followers`, `/following`, `/friends` 🔒 | Their connections, if you may see them |
| `POST` / `DELETE` | `/people/:id/follow` 🔒 | Follow (or ask to), or unfollow (or cancel the request) |
| `GET` | `/people/requests` 🔒 | People who asked to follow you |
| `POST` | `/people/:id/accept` 🔒 | Accept a follow request |
| `DELETE` | `/people/:id/follower` 🔒 | Decline a request or remove a follower |
| `POST` / `DELETE` | `/people/:id/block` 🔒 | Block or unblock |
| `GET` | `/people/blocked` 🔒 | People you blocked |

---

## Project structure

```
cLock-In/
├── ClockIn.png
├── README.md
└── clockin/
    ├── app/                      # React Native app (Expo)
    │   ├── src/
    │   │   ├── app/              # screens (expo-router): tabs, settings, categories, login, register
    │   │   ├── features/         # clock, journal, social, settings
    │   │   ├── components/       # panels, buttons, sheets, fields, photos, the creature
    │   │   ├── api/              # typed API client
    │   │   ├── lib/              # dates, tasks, repeats, reminders, photos + tests
    │   │   ├── state/            # session, data hooks, clock style
    │   │   └── theme/            # colors, spacing, fonts, light/dark
    │   ├── assets/
    │   ├── app.json
    │   └── .env.example
    ├── backend/                  # Node.js / Express API
    │   ├── config/               # MongoDB + Cloudinary setup
    │   ├── controllers/          # users, people, tasks, series, posts, uploads
    │   ├── middleware/           # JWT auth, rate limits, error handling
    │   ├── models/               # User, Follow, Block, Task, Series, Post
    │   ├── routes/
    │   ├── services/             # posts, repeating tasks, relations, visibility
    │   ├── test/                 # API tests
    │   ├── utils/
    │   ├── app.js
    │   ├── index.js
    │   └── .env.example
    └── mobile/                   # the original Flutter app, kept for reference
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

### Next
- [ ] **Share cards** for Instagram stories, and saving to the gallery
- [ ] **Moments**: quick photos for friends only, with streaks
- [ ] **Messages** between friends
- [ ] **iPhone widgets**

### Later
- [ ] **"Missed" view** for unfinished tasks from previous days
- [ ] **Insights**: weekly time-by-category summaries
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
