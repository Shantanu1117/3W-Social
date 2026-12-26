# 3W Social — Core Submission (`submission-core`)

This branch is the **strict two-collection internship submission version** of **3W Social**. The full-featured version (including stories, notifications, direct messaging, and reports) is preserved intact on the `main` branch.

## Strict Database Compliance

This branch uses **exactly two MongoDB collections** inside a dedicated database (`social_app_core`):

1. **`users`** — account credentials (`bcrypt`-hashed password), display name, bio, location, website, avatar/cover URLs, privacy settings, and embedded `followers`, `following`, and `bookmarks` ObjectId arrays.
2. **`posts`** — author reference, text, image/video URL, link URL, feeling, hashtags, embedded `poll`, embedded `likes` array, embedded `comments` array, and embedded `replies` inside each comment.

No other collections (`stories`, `notifications`, `conversations`, `messages`, `reports`) are registered, imported, or created on this branch.

## Features Retained

- User signup, login, logout, `bcrypt` password hashing, JWT authentication, protected routes, password update
- Duplicate email and case-insensitive username prevention
- User profiles, cover image & avatar upload (Cloudinary), bio/location/website editing, privacy visibility (`public` / `followers`)
- Follow / unfollow users, followers & following lists, suggested users
- Create text-only, image-only, combined text + image, video, link, feeling, and poll posts
- Edit own posts, delete own posts (with Cloudinary asset cleanup), share link counter
- Public feed (`For You`, `Following`, `Trending`, `Latest`) with pagination and hashtag/user/post search
- Atomic duplicate-safe like / unlike toggle
- Embedded comments, nested replies, and authorized comment deletion (comment author or post owner)
- Bookmarks / saved posts stored inside `users`

## Features Excluded on `submission-core`

Preserved on `main`, removed completely (both frontend and backend) from this branch:

- Stories (`stories`)
- Notifications (`notifications`)
- Direct Messaging (`conversations`, `messages`)
- Moderation Reports (`reports`)

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.

```env
# backend/.env
NODE_ENV=development
PORT=5001
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/social_app_core
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

```env
# frontend/.env
VITE_API_URL=http://localhost:5001/api
```

## Local Setup & Commands

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```

### Automated Tests & Production Build

```bash
# Backend tests (strictly asserts ['posts', 'users'] collections)
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

## Deployment

- **Backend (Render)**: `render.yaml` (`rootDir: backend`, `npm install`, `npm start`, health check `/api/health`). Set `MONGO_URI` pointing to **`social_app_core`**, `JWT_SECRET`, `CLIENT_URL`, and `CLOUDINARY_*`.
- **Frontend (Vercel)**: `frontend/vercel.json` SPA rewrites (`Root Directory: frontend`, `npm run build`, output `dist`). Set `VITE_API_URL` to your Render API URL ending in `/api`.
