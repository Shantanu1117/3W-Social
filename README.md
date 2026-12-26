# 3W Social

A full-stack social media web application built with React, Node.js, Express, MongoDB, and Cloudinary. Users can register and sign in securely, customize their profiles, publish rich posts (text, images, videos, links, feelings, and polls), share 24-hour stories, browse personalized and trending feeds, interact through likes, comments, nested replies, bookmarks, and follows, exchange direct messages, receive notifications, and search posts, people, and hashtags.

## Features

- **Authentication & Security**: Signup (`username`, `email`, `password`), login, `bcrypt` password hashing (12 salt rounds), JWT bearer authentication, session persistence across refreshes, password change, protected routes, Helmet security headers, rate limiting, CORS origin allowlist, and strict server-side input validation.
- **Rich Post Composer**: Publish text-only, image-only, combined text-and-image, video, link, feeling/activity, and poll posts with live media preview, drag-and-drop upload, upload progress bar, optional HTTPS Image URL attachment, edit own post, delete own post, and reporting.
- **Cloudinary Media Pipeline**: Server-side authenticated Multer memory uploads with MIME type and magic-byte validation (5 MB images, 25 MB videos), automatic optimization, orphan cleanup on DB failure, and automatic Cloudinary asset deletion when posts or stories are removed.
- **Stories (24-hour TTL)**: Add photo/video stories with captions, browse a horizontal scrollable stories strip, and view stories in a full-screen viewer with progress segments, keyboard/arrow navigation, view tracking, and author-only deletion.
- **Feed & Discovery**: Four working feed tabs (**For You**, **Following**, **Trending** via engagement-score aggregation, and **Latest**), clickable `#hashtags`, trending topics sidebar, suggested users, global search dropdown, Explore page (Posts / People / Hashtags tabs), and pagination.
- **Social Interactions**: Atomic duplicate-safe like/unlike toggle, embedded comments with nested replies and authorized comment deletion, share link counter, bookmarks/saved posts, follow/unfollow with real counts, and followers/following lists.
- **Profiles, Privacy & Settings**: Cover image and avatar upload via Cloudinary, display name, bio, location, website validation, privacy controls (`public` vs `followers`-only profile visibility and messaging permissions enforced server-side), password update, and logout.
- **Notifications & Direct Messaging**: Real-time persisted notifications for likes, comments, replies, follows, and messages with unread badges and mark-read controls; 2-pane direct messaging inbox with participant-only authorization and Cloudinary image attachments.
- **Responsive Design**: Custom CSS3 design system (no Tailwind CSS) featuring a 3-column desktop layout, tablet adaptation, and mobile bottom navigation bar with zero horizontal overflow.

## Technology Stack

### Frontend
- React 19 & Vite 7
- React Router DOM 7
- Axios (centralized client with JWT and unauthorized session interceptors)
- React Context API (`AuthContext`, `ToastContext`)
- Lucide React icons
- Custom CSS3 (`tokens.css`, `base.css`, `layout.css`, `components.css`, `feed.css`, `pages.css`, `auth.css`)

### Backend
- Node.js (ES Modules) & Express 5
- MongoDB & Mongoose 9
- `jsonwebtoken` & `bcrypt`
- `express-validator`
- `multer` & `cloudinary` (v2)
- `helmet`, `cors`, `express-rate-limit`, `dotenv`

## Project Architecture & Folder Structure

```text
3W-Social/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── postController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Conversation.js
│   │   ├── Message.js
│   │   ├── Notification.js
│   │   ├── Post.js
│   │   ├── Report.js
│   │   ├── Story.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── messageRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── postRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── searchRoutes.js
│   │   ├── storyRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── mediaService.js
│   │   ├── notificationService.js
│   │   └── postService.js
│   ├── tests/
│   │   └── api.test.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   ├── serializers.js
│   │   └── token.js
│   ├── validators/
│   │   ├── authValidators.js
│   │   └── postValidators.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── README.md
└── render.yaml
```

## Prerequisites

- Node.js 20+
- npm 10+
- MongoDB running locally (`mongodb://127.0.0.1:27017/social_app`) or a MongoDB Atlas URI
- Cloudinary account credentials (for direct image and video file uploads)

## Environment Variables

Never commit real `.env` files. Copy the example templates and populate them locally.

### Backend (`backend/.env`)

```bash
cp backend/.env.example backend/.env
```

Variables in `backend/.env`:

```env
NODE_ENV=development
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/social_app
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

> **Note for macOS users:** Port `5000` is commonly occupied by AirPlay Receiver (`ControlCenter`). Local development defaults to `PORT=5001`.

### Frontend (`frontend/.env`)

```bash
cp frontend/.env.example frontend/.env
```

Variables in `frontend/.env`:

```env
VITE_API_URL=http://localhost:5001/api
```

## Local Setup & Commands

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (in a separate terminal)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The API serves on `http://localhost:5001/api`.

### Production Start & Build

```bash
# Backend production start
cd backend
npm start

# Frontend production build
cd frontend
npm run build
```

## Running Tests

```bash
cd backend
npm test
```

The automated test suite (`backend/tests/api.test.js`) runs against an isolated temporary MongoDB database (`social_app_test_suite`), validates authentication, duplicate prevention, post creation/editing/deletion, polls, atomic likes, embedded comments/replies/comment deletion, privacy enforcement, follows, notifications, messages, search, reports, and upload security validation, then drops the temporary database.

## API Overview

| Group | Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Public | Server, DB connection, and Cloudinary config status |
| Auth | `POST` | `/api/auth/signup` | Public | Register account and issue JWT |
| Auth | `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT |
| Auth | `GET` | `/api/auth/me` | Required | Current authenticated user with counts |
| Users | `GET` | `/api/users/me` | Required | Full profile and unread badge counts |
| Users | `PATCH` | `/api/users/me` | Required | Update profile, privacy, avatar, and cover image |
| Users | `PATCH` | `/api/users/me/password` | Required | Change password (verifies current password) |
| Users | `GET` | `/api/users/me/bookmarks` | Required | Saved posts |
| Users | `GET` | `/api/users/suggestions` | Optional | Suggested users to follow |
| Users | `GET` | `/api/users/search` | Optional | Search users |
| Users | `GET` | `/api/users/:identifier` | Optional | Public/privacy-enforced profile by username or ID |
| Users | `POST` | `/api/users/:id/follow` | Required | Follow/unfollow toggle |
| Users | `GET` | `/api/users/:id/followers` | Optional | Followers list (privacy-enforced) |
| Users | `GET` | `/api/users/:id/following` | Optional | Following list (privacy-enforced) |
| Posts | `GET` | `/api/posts/trending/hashtags` | Public | Aggregated trending hashtags |
| Posts | `GET` | `/api/posts` | Optional | Paginated feed (`forYou`, `following`, `trending`, `latest`, `author`, `hashtag`, `search`, `mediaOnly`) |
| Posts | `POST` | `/api/posts` | Required | Create post (text, image, video, link, feeling, poll) |
| Posts | `GET` | `/api/posts/:id` | Optional | Single post (privacy-enforced) |
| Posts | `PATCH` | `/api/posts/:id` | Author | Edit post |
| Posts | `DELETE` | `/api/posts/:id` | Author | Delete post and associated Cloudinary asset |
| Posts | `POST` | `/api/posts/:id/like` | Required | Atomic like/unlike toggle |
| Posts | `POST` | `/api/posts/:id/bookmark` | Required | Bookmark/unbookmark toggle |
| Posts | `POST` | `/api/posts/:id/share` | Public | Increment share count |
| Posts | `POST` | `/api/posts/:id/poll/vote` | Required | Cast/update poll vote |
| Posts | `POST` | `/api/posts/:id/comments` | Required | Add embedded comment |
| Posts | `DELETE` | `/api/posts/:id/comments/:commentId` | Author/Owner | Delete comment |
| Posts | `POST` | `/api/posts/:id/comments/:commentId/replies` | Required | Reply to comment |
| Stories | `GET` / `POST` / `DELETE` | `/api/stories`, `/api/stories/:id` | Mixed | List active 24h stories, upload, view, delete |
| Notifications | `GET` / `PATCH` | `/api/notifications`, `/read-all`, `/:id/read` | Required | Fetch and mark notifications read |
| Messages | `GET` / `POST` | `/api/messages/conversations`, `/:id` | Required | 1:1 conversations and messages |
| Search | `GET` | `/api/search?q=` | Optional | Unified privacy-aware search |
| Reports | `POST` | `/api/reports` | Required | Report a post or user |

## Deployment Instructions

Deployment configuration files are included (`render.yaml` and `frontend/vercel.json`). The application is not deployed automatically by this repository.

### Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user.
2. Copy the SRV connection string ending in `/social_app`.

### Backend (Render)
1. Connect your GitHub repository to Render using `render.yaml` (Root Directory: `backend`, Build: `npm install`, Start: `npm start`, Health Check: `/api/health`).
2. Set environment variables in Render: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL` (your deployed Vercel frontend URL), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

### Frontend (Vercel)
1. Import your GitHub repository into Vercel with Root Directory `frontend`.
2. Build Command: `npm run build` | Output Directory: `dist`. SPA route rewrites are handled by `frontend/vercel.json`.
3. Set `VITE_API_URL` to your deployed Render API URL ending in `/api`.

## Database & Assignment Compliance Note

- The core assignment specification restricted the database to **two collections**: `users` and `posts` (with `likes` and `comments` embedded inside `posts`).
- `likes`, `comments`, `replies`, and `poll` remain embedded inside `posts`, and `followers`, `following`, and `bookmarks` are stored on `users`.
- To support the extended features requested after the initial MVP (**Stories**, **Notifications**, **Direct Messaging**, and **Reports**), the database currently uses **7 collections**: `users`, `posts`, `stories`, `notifications`, `conversations`, `messages`, and `reports`.
- If a strict 2-collection submission is required for grading, keep the core `users` + `posts` branch/submission separate or remove those 4 optional extended modules prior to final grading.

## Screenshots

- _Add desktop feed screenshot here (`docs/screenshots/feed-desktop.png`)._
- _Add profile page screenshot here (`docs/screenshots/profile.png`)._
- _Add mobile view screenshot here (`docs/screenshots/mobile.png`)._
