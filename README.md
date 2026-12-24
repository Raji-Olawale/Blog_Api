# Blog API

A REST API for user accounts, roles, posts, categories, comments, likes, and popular tags. It is built with Node.js, Express, TypeScript, and MongoDB through Mongoose.

See the [API developer guide](API_README.md), [API reference](docs/API.md), [database guide](docs/DATABASE.md), and the [TypeScript study guide](docs/STUDY_GUIDE.md).

## Requirements

- Node.js and npm
- A MongoDB instance for local development and runtime

## Installation

```sh
npm install
```

Copy `.env.example` to `.env` and set values for your environment. Keep `.env` private; never commit real credentials.

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | Runtime mode, such as `development` or `production`; defaults to `development`. |
| `PORT` | No | HTTP port; defaults to `5000`. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWTs. Production requires at least 32 characters. |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `7d`. |
| `CORS_ORIGINS` | No | Comma-separated browser origins. In development, localhost ports 3000 and 5173 are allowed by default; other modes default to none. |
| `ADMIN_NAME` | For seed | Name for the initial admin account. |
| `ADMIN_EMAIL` | For seed | Email for the initial admin account. |
| `ADMIN_PASSWORD` | For seed | Initial admin password; it must meet the password policy. |

## Seed

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`, make sure `MONGODB_URI` points to your development database, then run:

```sh
npm run seed
```

The seed command creates the admin account if it does not already exist and adds the default categories. It skips an existing admin with the same email.

## Run

Start the development server with automatic restart:

```sh
npm run dev
```

The API listens on `PORT` (5000 by default). Check `GET /api/health` for the health response.

## Build

Compile TypeScript into `dist/`:

```sh
npm run build
```

Run the compiled server after building:

```sh
npm start
```

## Test

Run the integration tests:

```sh
npm test
```

The tests start `mongodb-memory-server`, set test-only `NODE_ENV`, `MONGODB_URI`, and `JWT_SECRET` before importing the Express app, initialize model indexes, and clear collections between tests. They do not connect to the MongoDB URI in your `.env`. On first run, `mongodb-memory-server` downloads its pinned MongoDB test binary (7.0.14).
