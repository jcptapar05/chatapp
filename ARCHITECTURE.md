# Tinder-Style Chat App Architecture

## High-Level System Architecture

The application is built as a monorepo-style structure with separate `client` and `server` directories.

### Frontend (Client)

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**:
  - **Zustand**: Global client state (User session, UI state, Active chat).
  - **React Query (TanStack Query)**: Server state (Matches list, Profiles, History).
- **Real-time**: Socket.IO Client (Chat messages, User status, WebRTC Signaling).
- **Media**: WebRTC for Video Calls.

### Backend (Server)

- **Runtime**: Node.js
- **Framework**: Express (REST API)
- **Real-time**: Socket.IO (Websockets)
- **Language**: TypeScript
- **Database**: MySQL (via Drizzle ORM)
- **Storage**: Cloudinary/S3 (Images)
- **Authentication**: JWT (JSON Web Tokens)

### Data Flow

1.  **Auth**: User logs in -> JWT issued -> Stored in HttpOnly Cookie/LocalStorage -> Sent with API requests & Socket Handshake.
2.  **Matching**: User swipes -> API request -> DB Updates -> If Match -> Socket Event to both users.
3.  **Chat**: Messages sent via Socket.IO -> Persisted to MySQL -> Relayed to recipient.
4.  **Calls**: WebRTC Offer/Answer/ICE exchanged via Socket.IO signaling -> P2P Media Stream established.

## Database Schema (Drizzle ORM)

### Users Table

- `id`: uuid (pk)
- `email`: varchar (unique)
- `passwordHash`: varchar
- `createdAt`: timestamp

### Profiles Table

- `id`: uuid (pk)
- `userId`: uuid (fk)
- `name`: varchar
- `bio`: text
- `age`: int
- `gender`: enum
- `photos`: json (array of urls)
- `location`: point (or lat/long)

### Swipes Table

- `id`: uuid
- `swiperId`: uuid (fk)
- `targetId`: uuid (fk)
- `direction`: enum ('left', 'right')
- `createdAt`: timestamp
- _Index on (swiperId, targetId)_

### Matches Table

- `id`: uuid
- `userA`: uuid
- `userB`: uuid
- `createdAt`: timestamp

### Messages Table

- `id`: uuid
- `matchId`: uuid (fk)
- `senderId`: uuid (fk)
- `content`: text
- `type`: enum ('text', 'image', 'emoji')
- `status`: enum ('sent', 'delivered', 'seen')
- `createdAt`: timestamp

### MessageAttachments Table

- `id`: uuid
- `messageId`: uuid (fk)
- `url`: varchar
- `fileType`: varchar

---

## Folder Structure

### Client (/client)

Standard Next.js App Router structure.

- `app/`: Pages and layouts
- `components/ui`: shadcn components
- `components/features`: Feature-specific components (ChatWindow, SwipeCard)
- `lib/`: Utilities
- `hooks/`: Custom hooks (useSocket, useAuth)
- `store/`: Zustand stores
- `services/`: API calls

### Server (/server)

- `src/`
  - `config/`: Envs, DB config
  - `controllers/`: Request handlers
  - `db/`: Drizzle schema & migrations
  - `middlewares/`: Auth, Validation
  - `routes/`: Express routers
  - `services/`: Business logic
  - `sockets/`: Socket.IO event handlers
  - `utils/`: Helpers
  - `index.ts`: Entry point
