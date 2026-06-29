# Delivery Tracking — Frontend

React frontend for the real-time delivery tracking platform. Build tooling, Tailwind, routing, auth context, axios, and full REST + Socket.IO-backed dashboards for all three roles: customer, driver, dispatcher.

## Stack

- [Vite](https://vite.dev/) + React
- [Tailwind CSS v4](https://tailwindcss.com/) (via `@tailwindcss/vite`, no separate config file needed)
- [react-router-dom](https://reactrouter.com/) for routing, with role-based protected routes
- [axios](https://axios-http.com/) for REST calls, with interceptors for JWT auth and 401 handling
- [socket.io-client](https://socket.io/docs/v4/client-api/) for live order tracking, driver presence, and notifications
- [leaflet](https://leafletjs.com/) / [react-leaflet](https://react-leaflet.js.org/) for the order-tracking map

## Prerequisites

This frontend talks to the backend at `http://localhost:3000`. Start that first — from the backend's own directory:

```bash
docker compose up -d   # Postgres + Redis
npm run migrate
npm run dev
```

Confirm it's healthy: `curl http://localhost:3000/health` should return `{"status":"ok","db":"connected","redis":"connected"}`.

**Note:** the backend's REST API had no CORS middleware, so browser requests from this frontend (port 5173) to the backend (port 3000) were blocked. This was fixed in the backend (`app.use(cors())` added in `src/app.js`, mirroring the permissive local-dev `origin: '*'` already used for Socket.IO) as part of getting this frontend working — if you're pointing this at a different/older copy of the backend, make sure that's in place.

## Setup

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:5173` (Vite's default).

Other scripts:

```bash
npm run build     # production build
npm run preview   # preview the production build locally
npm run lint      # oxlint
```

## Project structure

```
src/
  api/          axios instance + REST calls: axios.js, auth.js, orders.js, drivers.js
  components/   ProtectedRoute, Navbar, StatusBadge, Spinner, ErrorBanner, Toast, ConnectionBanner
  pages/
    auth/       Login.jsx
    customer/   CustomerOrders.jsx, CreateOrder.jsx, TrackOrder.jsx
    driver/     DriverOrders.jsx
    dispatcher/ Dashboard.jsx
    Unauthorized.jsx
  hooks/        custom hooks (empty for now)
  context/      AuthContext.jsx
  socket/       socket.js — Socket.IO client wrapper
```

## Pages

- **Customer** — `/customer/orders` lists the customer's orders (`GET /orders`) as cards with a color-coded status badge; `/customer/create` (`POST /orders`) creates one; `/customer/track/:orderId` (`GET /orders/:id` + `GET /drivers/:id/location` for the initial position) shows order details over a Leaflet map centered on Pakistan, with the driver marker then moving live as `order:tracking` events arrive.
- **Driver** — `/driver/orders` lists orders assigned to the driver (`GET /orders`, already scoped server-side) with a status-appropriate action button (`PUT /orders/:id`) that walks the order through `assigned → picked_up → in_transit → delivered`, refetching the list after each transition. A live `notification` (new assignment) also triggers a toast and an automatic refetch, with no manual refresh needed.
- **Dispatcher** — `/dispatcher/dashboard` shows Active Drivers (`GET /drivers`, with an online/offline/busy dot and a "last seen" line once a live location has arrived) alongside All Orders (`GET /orders`, driver name resolved by cross-referencing the drivers list); orders still in `created` get an "Assign Driver" button that opens a modal and calls `PUT /orders/:id` with `{ status: 'assigned', driverId }`, then refreshes both lists. Driver online/offline dots and a "delivered" toast update live via sockets, independent of any refetch.

Note: orders only carry `customerId`/`driverId` from the API, not names (there's no `GET /users/:id` endpoint) — customer references render as `Customer #<id>`; driver names are resolved client-side from the already-fetched drivers list where possible.

## Real-time (Socket.IO)

`src/socket/socket.js` exports a single `autoConnect: false` socket instance plus `connect(token)`/`disconnect()`. Its lifecycle is owned entirely by `AuthContext` (see below) — pages just call `socket.on(event, handler)` inside a `useEffect` and clean up with `socket.off` on unmount; nobody connects or disconnects the socket directly.

| Page | Listens for | Effect |
|---|---|---|
| `TrackOrder` | `order:tracking` | Moves the driver marker on the map |
| `TrackOrder` | `notification` (matching this order) | Toast |
| `DriverOrders` | `notification` | Toast + refetch the order list |
| `Dashboard` | `active:drivers` | Updates that driver's "last seen" location |
| `Dashboard` | `status:update` | Updates that driver's online/offline/busy dot |
| `Dashboard` | `notification` (`status === 'delivered'`) | Toast |

`TrackOrder` also emits `order:subscribe` on mount to join the order's room (required for `order:tracking` to reach it at all — the backend doesn't broadcast that event to anyone who hasn't joined). Driver and dispatcher sockets auto-join their rooms server-side on connect, so no equivalent subscribe call is needed there.

Shared pieces:
- `ToastProvider`/`useToast` (`src/components/Toast.jsx`) — stacked, auto-dismissing (4s) notifications, mounted once in `main.jsx` so any page can call `addToast(message)`.
- `ConnectionBanner` (`src/components/ConnectionBanner.jsx`) — a thin "Reconnecting..." banner shown under the Navbar if the socket drops *after* having connected once (not during the initial handshake). Mounted in all three role layouts in `App.jsx`.

## Auth flow

- `AuthContext` (`src/context/AuthContext.jsx`) holds `{ token, role, userId }` in state and mirrors it to `localStorage` so a page refresh doesn't log the user out. Exposes `user`, `login(token, role, userId)`, `logout()`.
- That same context also owns the socket connection lifecycle: a `useEffect` keyed on `user` calls `connect(user.token)` whenever a token is present and `disconnect()` when it isn't. This covers a fresh login *and* a plain page refresh (which restores `user` from `localStorage` without ever touching the Login page) in one place — `Login.jsx` and `Navbar.jsx` don't call `connect`/`disconnect` themselves.
- `src/api/axios.js` attaches `Authorization: Bearer <token>` from `localStorage` to every outgoing request, and redirects to `/login` on a `401` from any *protected* route. Requests to `/auth/*` are excluded from this redirect, so a `401` from a failed login (wrong password) is left for the calling page to handle and display inline, instead of forcing a hard reload that would wipe out the error before it's shown.
- `src/socket/socket.js` creates the underlying Socket.IO instance with `autoConnect: false` and exports `connect(token)`/`disconnect()` for `AuthContext` to call (the token goes in the handshake `auth` object, as the backend's socket middleware expects).
- Routes are role-gated by `ProtectedRoute` (`src/components/ProtectedRoute.jsx`): unauthenticated users are redirected to `/login`, authenticated users with the wrong role are redirected to `/unauthorized`.

| Role | Route prefix | Landing page |
|---|---|---|
| customer | `/customer/*` | `/customer/orders` |
| driver | `/driver/*` | `/driver/orders` |
| dispatcher | `/dispatcher/*` | `/dispatcher/dashboard` |

`/` redirects to `/login`.

## Verified against the running backend

Confirmed end-to-end with the backend running locally (Postgres + Redis via `docker compose`, migrations applied, `npm run dev`):

- Registered one test user per role via `POST /auth/register`: `test.customer@example.com`, `test.driver@example.com`, `test.dispatcher@example.com` (all password `abc12345`).
- Logged in through the actual UI at `/login` for each role and confirmed the redirect to the correct landing page (`/customer/orders`, `/driver/orders`, `/dispatcher/dashboard`), with the placeholder page rendering the logged-in user's role.
- Confirmed a wrong password renders the backend's `"invalid email or password"` message inline on the login form, without losing the entered email.
- Confirmed the Socket.IO client connects right after login — the backend's terminal logs the socket's `disconnect` event tagged with the correct `userId`/`role` once the session ends, confirming the handshake (and its JWT) was accepted.
- Confirmed a page refresh while logged in keeps the session (token/role/userId read back from `localStorage`).

Two real issues surfaced and were fixed during this verification, both noted above:
1. The backend had no CORS middleware on its REST routes — added `cors` there.
2. The frontend's global 401-redirect interceptor was firing on failed *login* attempts too, hard-redirecting and wiping the inline error before it rendered — scoped the interceptor to skip `/auth/*` requests.

### Dashboards (customer / driver / dispatcher)

Driven end-to-end through the real UI in a headless browser against the running backend, as one continuous flow:

- Customer logs in, creates an order via the form → it appears in `/customer/orders` with a gray "Created" badge.
- Dispatcher logs in, sees that order in All Orders with an "Assign Driver" button, opens the modal, picks the test driver, confirms → order flips to a blue "Assigned" badge and the driver's name replaces "Unassigned" in both the order list and (implicitly) for the driver themselves.
- Driver logs in, sees the order, and walks it through `Mark Picked Up → Mark In Transit → Mark Delivered`, each click calling `PUT /orders/:id` and refetching; the button is replaced by "Completed" once delivered.
- Customer tracks the order mid-transit from `/customer/orders` → `/customer/track/:id`: order details render, and the Leaflet map renders centered on Pakistan at zoom 6 with working zoom controls and OpenStreetMap tiles actually loading (confirmed separately by waiting on `.leaflet-tile-loaded`). No driver-location marker appears since this driver never sent a `location:update` — handled gracefully (a quiet 404, not an error banner) with a "no live location yet" note, exactly as expected without Day 3's socket wiring.
- Customer sees the final "Delivered" (green) badge back on `/customer/orders`.
- Logout (tested from the dispatcher dashboard's Navbar) calls `POST /auth/logout` (`200`), disconnects the socket, clears `localStorage`, and redirects to `/login`.

One Vite dev-server quirk hit along the way, not a code bug: `leaflet`/`react-leaflet` got discovered and re-optimized by Vite's dependency bundler mid-session (since `TrackOrder.jsx` was the first page to actually import them), which briefly broke the module graph with a `SyntaxError` in the browser console. Clearing `node_modules/.vite` and restarting the dev server resolved it — if you see a similar error after adding a new dependency, restart `npm run dev` rather than debugging the importing code.

### Real-time updates

Driven end-to-end through the real UI (three logged-in browser contexts: customer, driver, dispatcher) against the running backend, with the driver's *own* already-connected socket used to emit `location:update` (via a dynamic `import()` of the same module the app already loaded, not a separate stand-in connection):

1. Dispatcher dashboard shows the test driver as Offline; the driver logs in and the dot flips to Online live, with no page reload.
2. Customer creates an order; dispatcher assigns the test driver to it; the driver tab shows a "You have been assigned a new order." toast and the order appears in its list with no manual refresh.
3. Customer opens `/customer/track/:id`; the driver emits a `location:update` through its live connection; the marker appears on the customer's map with the right driver id in its popup, and the dispatcher's Active Drivers list picks up the same broadcast as a "last seen" line under that driver.
4. Driver walks the order to delivered; the dispatcher tab (never reloaded since the assignment step) shows an "Order #&lt;id&gt; has been delivered." toast live.
5. The driver tab closes (simulating going offline); the dispatcher's dot flips back to Offline live, again with no reload.

**One real bug found and fixed:** the socket only ever connected from inside `Login.jsx`'s submit handler. A page refresh restores the logged-in user from `localStorage` just fine (REST still works via the axios interceptor), but nothing reconnected the socket — so every real-time feature on this page would silently stop working after a refresh until the user logged out and back in. Fixed by moving the connect/disconnect lifecycle into `AuthContext` (see [Auth flow](#auth-flow) above), keyed on `user` rather than on the act of logging in specifically. Caught by this verification because the dispatcher test reloads the page once (to pick up a newly-created order via REST, since new-order visibility isn't socket-wired) and the delivered notification stopped arriving after that reload, before the fix.
