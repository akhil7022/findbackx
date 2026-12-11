# FindBack

FindBack is a lost-and-found reporting and recovery app for campuses, venues, and shared public spaces. People can report a found item, browse reports, submit a claim with identifying details, and track its review. Staff use a protected admin area to manage items and claims, scan an approved claim QR code, confirm the claimant and storage location, and record a handover.

## MVP scope and acceptance criteria

- A public user can submit a found-item report with descriptive fields and optional photos; the API saves the item to MongoDB and returns a success response.
- A user can claim an item and use a tracking link to see the latest decision status.
- After a claim is approved, the tracking page displays a QR code. An authenticated admin can scan it or enter its reference, see claimant/item/storage details, and mark the handover complete.
- Item and claim decisions are persisted and recorded in the audit log.
- Public users cannot access admin operations. Production credentials and environment files are not committed.

Out of scope for this prototype: live messaging, payment, automatic identity verification, and production-grade multi-organization tenancy.

## Architecture

The client is a React 18 and Vite single-page app in `client/`. It serves public reporting, search, item details, claim forms and tracking, plus protected admin screens. The server is an Express 5 API in `server/`, using Mongoose and MongoDB Atlas. Backend code is organized into configuration, controllers, middleware, models, routes, services, and utilities. Item photos are processed server-side and stored in MongoDB GridFS. Approved-claim QR codes resolve to a public status endpoint; the admin scan details and handover endpoint require admin authentication.

## Run locally

Use Node.js 18 or later and a MongoDB database. Install each package set separately:

```sh
cd server && npm ci
cd ../client && npm ci
```

Create `server/.env` with the required values:

```dotenv
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
MONGODB_DB_NAME=findback
JWT_SECRET=<at-least-32-random-characters>
JWT_REFRESH_SECRET=<at-least-32-random-characters>
CLIENT_URL=http://localhost:5173
PUBLIC_BASE_URL=http://localhost:3000
SEED_ADMIN_EMAIL=<admin-email>
SEED_ADMIN_PASSWORD=<unique-password-of-at-least-8-characters>
```

In `client/.env`, set `VITE_API_URL=http://localhost:3000`. Start the API and frontend in separate terminals:

```sh
cd server && npm run dev
cd client && npm run dev
```

The API health endpoint is `GET http://localhost:3000/api/health`. Create or seed an admin account using the project's seed procedure and change any bootstrap credentials before sharing a deployment. Do not use production data in a development environment.

## Checks

```sh
cd client && npm run build
cd ../server && npm test
```

The current backend test covers the health response only. Reporting, claim tracking, QR rendering, protected admin scanning, and handover have been exercised against the running preview, but automated browser/database integration coverage remains a project gap.

## Deploy frontend and API to Vercel

The client and API can be deployed as two Vercel projects from the same private GitHub repository. The client uses `client/vercel.json` for SPA routing, and the API exports its Express app from `server/src/app.js`. Keep all `.env` files out of Git; the root `.gitignore` excludes them.

1. Keep the frontend project's Root Directory set to `client`; note its deployed URL.
2. Create another Vercel project from the same repository and set its Root Directory to `server`. Add `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET` (each at least 32 characters), `CLIENT_URL` (the frontend URL), `PUBLIC_BASE_URL` (the API URL), and `NODE_ENV=production` to the API project. Deploy it.
3. Set `VITE_API_URL` in the frontend project's environment variables to the API project's base URL without a trailing slash, then redeploy the frontend.
4. Confirm `GET <API project URL>/api/health` reports a connected database and test reporting, claims, and admin login from the deployed site.

Do not put database credentials or JWT secrets in Git or the frontend project's environment variables.

## Project map

```text
client/                     React/Vite app and static item photo fallbacks
client/src/pages/            Public and admin screens
client/src/components/       Shared layout and UI components
client/src/styles/            App styles
server/src/config/            Environment validation
server/src/controllers/       Authentication controllers
server/src/db/                MongoDB connection
server/src/middleware/        Authentication, upload, validation, errors
server/src/models/            Mongoose schemas
server/src/routes/            Public and admin API routes
server/src/services/          Domain operations
server/tests/                 Node test-runner tests
```

## Known limitations

The built-in test suite is still small and does not provide a full end-to-end regression net. The frontend contains demonstration fallback content when the API is unavailable. Production hosting and origin configuration must be set up and verified separately; the temporary preview is not a permanent deployment. Rotate any database password that was shared in chat before using the project outside this sandbox.
