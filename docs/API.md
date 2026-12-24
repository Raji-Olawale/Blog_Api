# API Reference

All paths are relative to the API host. JSON endpoints use `Content-Type: application/json`. Authenticated requests send `Authorization: Bearer <token>`. Roles are `user` and `admin`; admin routes require both authentication and the `admin` role.

Successful responses use `{ "success": true, "data": ... }`, sometimes with a `message` and/or top-level `pagination`. Errors use `{ "success": false, "message": "..." }`; development mode may also include a stack. Unless a row says otherwise, validation errors are 400, unauthenticated requests are 401, and unexpected errors are 500. The API's rate limiters can return 429.

JSON request bodies are limited to 100 KB (413 if exceeded). A browser request from a disallowed CORS origin receives 403. Invalid JSON receives 400.

Pagination defaults to `page=1` and `limit=10`; `page` must be at least 1 and `limit` must be 1–50.

## Health

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `GET /api/health` | None | None | Public | 200: `{ success: true, message }` | 500 |

## Authentication and Profile

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `POST /api/auth/register` | None | `{ name, email, password }`. Name 2–50 chars; password 8–72 chars and must contain a letter and a number. | Public | 201: `data.user`, `data.token` | 400 invalid input; 409 email already used; 429 rate limit |
| `POST /api/auth/login` | None | `{ email, password }` | Public | 200: `data.user`, `data.token` | 400 invalid input; 401 invalid credentials; 403 account deactivated; 429 rate limit |
| `GET /api/auth/me` | None | None | Bearer token | 200: `data.user` | 401 missing/invalid/expired/ended token; 403 inactive account |
| `POST /api/auth/logout` | None | None | Bearer token | 200: `message: "Logged out successfully"` | 401 missing/invalid/expired/ended token; 403 inactive account |
| `PATCH /api/users/me` | None | `{ name }`, 2–50 chars | Bearer token | 200: `message`, `data.user` | 400 invalid input; 401/403 auth failure; 404 user missing |
| `PATCH /api/users/me/password` | None | `{ currentPassword, newPassword }`; new password follows registration policy and must differ from current password. | Bearer token | 200: `message`, `data.token` (replacement token) | 400 invalid input or incorrect current password; 401/403 auth failure; 404 user missing; 429 rate limit |

Logout increments the user's token version, ending all of that user's existing sessions.

## Administration

All routes below require an admin bearer token.

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `GET /api/admin/users` | Query: `page`, `limit`, optional `role=user\|admin`, `isActive=true\|false` | None | Admin | 200: `data.users`, `pagination` | 400 invalid query; 401 unauthenticated; 403 wrong role |
| `GET /api/admin/users/:id` | `id`: 24-character hex ObjectId | None | Admin | 200: `data.user` | 400 invalid ID; 401/403 auth failure; 404 user missing |
| `PATCH /api/admin/users/:id/status` | `id`: ObjectId | `{ isActive: boolean }` | Admin | 200: `message`, `data.user` | 400 invalid ID/body or admin trying to deactivate self; 401/403 auth failure; 404 user missing |
| `GET /api/admin/posts` | Query: `page`, `limit`, optional `status=draft\|published`, `author` ObjectId | None | Admin | 200: `data.posts`, `pagination` | 400 invalid query; 401/403 auth failure |
| `GET /api/admin/comments` | Query: `page`, `limit`, optional `post` ObjectId | None | Admin | 200: `data.comments`, `pagination` | 400 invalid query; 401/403 auth failure |

## Posts

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `POST /api/posts` | None | `{ title, content, category, excerpt?, featuredImage?, tags?, status? }`. Title 3–150 chars; category is an ObjectId; at most 10 tags; status defaults to `draft`. Publishing requires a non-empty excerpt. | Bearer token | 201: `message`, `data.post` | 400 invalid input or category does not exist; 401/403 auth failure; 413 body over 100 KB |
| `GET /api/posts` | Query: `page`, `limit`, optional `q` (text search), `title`, `category` (ObjectId or slug), `tags` (comma-separated, up to 5), `sort=newest\|oldest` | None | Public | 200: `data.posts`, `pagination` | 400 invalid query; 404 category slug not found |
| `GET /api/posts/mine` | Query: `page`, `limit`, optional `status=draft\|published` | None | Bearer token | 200: `data.posts`, `pagination` | 400 invalid query; 401/403 auth failure |
| `GET /api/posts/:idOrSlug` | `idOrSlug`: post ObjectId or slug | None | Public; optional bearer token adds `likedByMe`; admin can read inactive authors' published posts | 200: `data.post` | 404 post missing, private draft, or inactive author; 401/403 if a supplied token is invalid/inactive |
| `PATCH /api/posts/:id` | `id`: ObjectId | Any non-empty subset of `{ title, content, excerpt, featuredImage, category, tags, status }` | Bearer token; owner or admin | 200: `message`, `data.post` | 400 invalid ID/body or missing category; 401/403 auth failure or published post owned by another user; 404 missing post/draft not owned |
| `DELETE /api/posts/:id` | `id`: ObjectId | None | Bearer token; owner or admin | 200: `message` | 400 invalid ID; 401/403 auth failure or published post owned by another user; 404 missing post/draft not owned |
| `POST /api/posts/:postId/like` | `postId`: ObjectId | None | Bearer token | 200: `data.liked`, `data.likesCount` | 400 invalid ID; 401/403 auth failure; 404 post missing/not published/author inactive; 409 already liked |
| `DELETE /api/posts/:postId/like` | `postId`: ObjectId | None | Bearer token | 200: `data.liked`, `data.likesCount` | 400 invalid ID; 401/403 auth failure; 404 post missing/not published/author inactive or caller has not liked it |

Draft reads are available to their author and admins only. Reading a published post increments `viewCount` unless the reader is its author. Deleting a post also deletes its comments and likes.

## Comments

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `POST /api/posts/:postId/comments` | `postId`: ObjectId | `{ content }`, 1–1000 non-whitespace chars | Bearer token | 201: `message`, `data.comment` | 400 invalid ID/body; 401/403 auth failure; 404 post missing, not published, or author inactive |
| `GET /api/posts/:postId/comments` | `postId`: ObjectId; query `page`, `limit` | None | Public | 200: `data.comments`, `pagination` | 400 invalid ID/query; 404 post missing, not published, or author inactive |
| `PATCH /api/comments/:id` | `id`: comment ObjectId | `{ content }`, 1–1000 non-whitespace chars | Bearer token; comment author | 200: `message`, `data.comment` | 400 invalid ID/body; 401/403 auth failure or not comment owner; 404 comment missing |
| `DELETE /api/comments/:id` | `id`: comment ObjectId | None | Bearer token; comment author or admin | 200: `message` | 400 invalid ID; 401/403 auth failure or insufficient role; 404 comment missing |

## Categories and Tags

| Method and path | Parameters | Request body | Authentication | Success response | Error responses |
| --- | --- | --- | --- | --- | --- |
| `GET /api/categories` | None | None | Public | 200: `data.categories` | 500 |
| `POST /api/categories` | None | `{ name, description? }`; name 2–50 chars, description at most 300 chars | Admin bearer token | 201: `message`, `data.category` | 400 invalid input; 401/403 auth failure; 409 duplicate name/slug |
| `GET /api/categories/:idOrSlug` | `idOrSlug`: category ObjectId or slug | None | Public | 200: `data.category` | 404 category missing |
| `GET /api/categories/:idOrSlug/posts` | `idOrSlug`: category ObjectId or slug; query `page`, `limit` | None | Public | 200: `data.posts`, `pagination` | 400 invalid query; 404 category missing |
| `PATCH /api/categories/:id` | `id`: ObjectId | Non-empty subset of `{ name, description }` | Admin bearer token | 200: `message`, `data.category` | 400 invalid ID/body; 401/403 auth failure; 404 category missing; 409 duplicate name/slug |
| `DELETE /api/categories/:id` | `id`: ObjectId | None | Admin bearer token | 200: `message` | 400 invalid ID; 401/403 auth failure; 404 category missing; 409 category is used by one or more posts |
| `GET /api/tags` | None | None | Public | 200: `data.tags` (each has `name` and `count`) | 500 |

Category deletion is rejected while posts reference that category. Deactivating an author hides their published posts from public content routes without deleting their data; reactivating them makes that content visible again.
