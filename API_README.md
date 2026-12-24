# Blog API Developer Guide

A REST API for authentication, user profiles, posts, categories, comments, likes, tags, and administration.

- Base URL: `https://blogapi-production-6acd172e.up.railway.app/api`
- Format: JSON
- Authentication: JWT bearer tokens
- Detailed endpoint reference: [docs/API.md](docs/API.md)

## Technology

- Node.js and Express
- TypeScript
- MongoDB and Mongoose
- Zod request validation
- JWT authentication
- bcrypt password hashing

## Run locally

### 1. Install dependencies

```sh
npm install
```

### 2. Configure environment variables

Create `.env` in the project root:

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/blog-api
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Required only for npm run seed
ADMIN_NAME=API Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=AdminPassword123
```

`MONGODB_URI` and `JWT_SECRET` are required. In production, `JWT_SECRET` must contain at least 32 characters.

### 3. Start the server

```sh
npm run dev
```

The API is available at `https://blogapi-production-6acd172e.up.railway.app/api`. Confirm it with:

```sh
curl https://blogapi-production-6acd172e.up.railway.app/api/health
```

### 4. Optionally create an admin

Set the admin values in `.env`, then run:

```sh
npm run seed
```

This creates the initial admin and default categories. It does not overwrite an existing account with the same email.

## Authentication

Register or log in to receive a JWT:

```sh
curl -X POST https://blogapi-production-6acd172e.up.railway.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"Password123"}'
```

Copy `data.token` from the JSON response and send it as a bearer token:

```sh
curl https://blogapi-production-6acd172e.up.railway.app/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

The API accepts the following roles:

- `user`: manage their profile and own content
- `admin`: perform administration and moderate any comments

`POST /api/auth/logout` invalidates all existing sessions for the user.

## Response format

Successful responses use:

```json
{
  "success": true,
  "message": "Optional success message",
  "data": {}
}
```

Paginated responses also contain:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "pages": 5
  }
}
```

Errors use:

```json
{
  "success": false,
  "message": "Human-readable error"
}
```

The development environment may include an additional `stack` property.

## Request rules

- Send JSON with `Content-Type: application/json`.
- The JSON body limit is 100 KB.
- Pagination defaults to `page=1&limit=10`.
- `limit` must be between 1 and 50.
- Object IDs are 24-character hexadecimal MongoDB ObjectIds.
- CORS requests must use an origin configured in `CORS_ORIGINS`.
- Rate limits may return `429 Too Many Requests`.

## Core workflows

### Create a post

```sh
curl -X POST https://blogapi-production-6acd172e.up.railway.app/api/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"Getting started with the API",
    "content":"This is the post body.",
    "excerpt":"A short introduction",
    "category":"CATEGORY_OBJECT_ID",
    "tags":["api","tutorial"],
    "status":"published"
  }'
```

A post starts as `draft` unless `status` is supplied. Publishing requires a non-empty excerpt.

### Search posts

```sh
curl "https://blogapi-production-6acd172e.up.railway.app/api/posts?page=1&limit=10&sort=newest&q=api"
```

Available post filters include:

- `q`: text search
- `title`: title match
- `category`: category ObjectId or slug
- `tags`: comma-separated tags, up to five
- `sort`: `newest` or `oldest`

### List or read comments

```sh
curl "https://blogapi-production-6acd172e.up.railway.app/api/posts/POST_OBJECT_ID/comments?page=1&limit=10"
```

Add a comment:

```sh
curl -X POST https://blogapi-production-6acd172e.up.railway.app/api/posts/POST_OBJECT_ID/comments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Useful explanation."}'
```

### Like and unlike a post

```sh
curl -X POST https://blogapi-production-6acd172e.up.railway.app/api/posts/POST_OBJECT_ID/like \
  -H "Authorization: Bearer YOUR_TOKEN"

curl -X DELETE https://blogapi-production-6acd172e.up.railway.app/api/posts/POST_OBJECT_ID/like \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Endpoint groups

| Group | Public | Authenticated | Admin |
| --- | --- | --- | --- |
| Health | `GET /api/health` | - | - |
| Authentication | Register and login | Current user, logout | - |
| Profile | - | Update profile and password | - |
| Posts | List and read published posts | Create, update, delete, like, and list own posts | Read drafts and administer posts |
| Comments | List published-post comments | Create, update, delete own comments | Delete comments |
| Categories | List and read categories and category posts | - | Create, update, and delete categories |
| Tags | List popular tags | - | - |
| Administration | - | - | User and content management |

## Main routes

```text
GET    /api/health

POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
POST   /api/auth/logout

PATCH  /api/users/me
PATCH  /api/users/me/password

GET    /api/admin/users
GET    /api/admin/users/:id
PATCH  /api/admin/users/:id/status
GET    /api/admin/posts
GET    /api/admin/comments

POST   /api/posts
GET    /api/posts
GET    /api/posts/mine
GET    /api/posts/:idOrSlug
PATCH  /api/posts/:id
DELETE /api/posts/:id
POST   /api/posts/:postId/like
DELETE /api/posts/:postId/like

POST   /api/posts/:postId/comments
GET    /api/posts/:postId/comments
PATCH  /api/comments/:id
DELETE /api/comments/:id

GET    /api/categories
POST   /api/categories
GET    /api/categories/:idOrSlug
GET    /api/categories/:idOrSlug/posts
PATCH  /api/categories/:id
DELETE /api/categories/:id
GET    /api/tags
```

## Status codes

| Code | Meaning |
| --- | --- |
| `200` | Request succeeded |
| `201` | Resource created |
| `400` | Invalid parameters or request body |
| `401` | Missing, invalid, expired, or revoked bearer token |
| `403` | Authenticated but forbidden, inactive, or blocked by CORS |
| `404` | Route or resource not found |
| `409` | Conflict, such as duplicate data or an existing like |
| `413` | Request body exceeds 100 KB |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |

## Content behavior

- Draft posts are readable only by their author and admins.
- Published posts owned by inactive authors are hidden from public routes.
- Reading a published post increments `viewCount`, except when the author reads their own post.
- Deleting a post also deletes its comments and likes.
- A category cannot be deleted while posts reference it.
- Deleting a comment requires either comment ownership or the admin role.
- Updating a comment is restricted to the comment author.

## Tests

Run the integration test suite:

```sh
npm test
```

The tests use `mongodb-memory-server`, so they do not require or modify the MongoDB instance configured in `.env`.

## Build and production

```sh
npm run build
npm start
```

The build writes JavaScript to `dist/`. The production server starts through `dist/server.js` and requires `NODE_ENV=production`, `MONGODB_URI`, and a sufficiently strong `JWT_SECRET`.
