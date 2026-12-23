# Project 100 API Endpoint Notes

## Authentication and users

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /api/auth/register | Public | Register a user |
| POST | /api/auth/login | Public | Log in |
| POST | /api/auth/logout | Authenticated | Logout everywhere by incrementing tokenVersion |
| GET | /api/auth/me | Authenticated | Return the current user |
| PATCH | /api/users/me | Authenticated | Update name |
| PATCH | /api/users/me/password | Authenticated | Change password |

## Admin users and posts

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /api/admin/users | Admin | Paginated/filterable user list |
| GET | /api/admin/users/:id | Admin | Get one user |
| PATCH | /api/admin/users/:id/status | Admin | Activate/deactivate a user |
| GET | /api/admin/posts | Admin | Paginated drafts and published posts |
| GET | /api/admin/comments | Admin | Paginated moderation comment list |

## Posts

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /api/posts | Authenticated | Create a draft or published post |
| GET | /api/posts | Public | Search/filter/paginate published posts |
| GET | /api/posts/mine | Authenticated | List the caller's posts |
| GET | /api/posts/:idOrSlug | Optional auth | Get a post by id or slug |
| PATCH | /api/posts/:id | Authenticated | Edit an allowed post |
| DELETE | /api/posts/:id | Authenticated | Delete post and related comments/likes |
| POST | /api/posts/:postId/like | Authenticated | Like a published post |
| DELETE | /api/posts/:postId/like | Authenticated | Unlike a published post |

## Categories and tags

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /api/categories | Public | List categories |
| GET | /api/categories/:idOrSlug | Public | Get category by id or slug |
| POST | /api/categories | Admin | Create category |
| PATCH | /api/categories/:id | Admin | Update category and regenerate slug |
| DELETE | /api/categories/:id | Admin | Delete unused category |
| GET | /api/categories/:idOrSlug/posts | Public | Paginated published posts in category |
| GET | /api/tags | Public | Popular published-post tags |

## Comments

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | /api/posts/:postId/comments | Authenticated | Comment on published post |
| GET | /api/posts/:postId/comments | Public | Paginated published-post comments |
| PATCH | /api/comments/:id | Comment author | Edit own comment |
| DELETE | /api/comments/:id | Author or admin | Delete comment |

# Architecture summary

The request starts in an Express route, then validation middleware cleans Zod input. The thin controller calls a service. The service owns database rules and throws AppError for expected HTTP failures. Mongoose models and hooks enforce schema fields, password hashing, slugs, timestamps, tag normalization, and indexes.

Security decisions include JWT id/version/password-change checks, database-loaded current users, role authorization, private draft visibility, author-only comment edits, and unique Like records. Likes and view counts use atomic MongoDB updates. Counter changes and separate Like writes have a known drift tradeoff unless transactions or reconciliation are added later.

# Day 5 remaining

Day 5 is deployment, production configuration, final documentation/testing, environment safety, and optional cleanup. Rate limiting, CORS, helmet, Swagger, and automated tests are still out of scope until the Day 5 feature asks for them.
