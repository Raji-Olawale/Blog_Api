# Database Guide

The API uses MongoDB through Mongoose. ObjectId fields with `ref` describe relationships that Mongoose can populate; they are not MongoDB foreign keys and do not cascade automatically. MongoDB also creates an `_id` index for every collection. Unless stated otherwise, schemas have `createdAt` and `updatedAt` timestamps.

## User Collection

Model: `User` (`users` collection).

| Field | Type and rules |
| --- | --- |
| `name` | Required string, trimmed, 2–50 characters. |
| `email` | Required string, trimmed, lowercased, valid email; unique. |
| `password` | Required string, stored as a bcrypt hash, hidden from normal queries. |
| `role` | `user` or `admin`; defaults to `user`. |
| `isActive` | Boolean; defaults to `true`. |
| `passwordChangedAt` | Optional date set when an existing password is changed. |
| `tokenVersion` | Number, defaults to `0`; incremented on logout to invalidate existing JWTs. |
| `createdAt`, `updatedAt` | Mongoose timestamps. |

**Indexes:** unique `email`, plus MongoDB's default `_id` index.

**Relationships:** referenced by `Post.author`, `Comment.author`, and `Like.user`.

**Delete/deactivation:** there is no user-delete endpoint or automatic user cascade. Admin deactivation only changes `isActive`; it does not delete the user, posts, comments, or likes. Public published-post reads, comments, likes, and popular-tag counts exclude inactive authors' posts. Admins may still read those published posts. Reactivating the author makes the retained data available again.

## Category Collection

Model: `Category` (`categories` collection).

| Field | Type and rules |
| --- | --- |
| `name` | Required trimmed string, 2–50 characters; unique. |
| `description` | Optional trimmed string, at most 300 characters. |
| `slug` | Required slug generated from `name`; unique. |
| `createdAt`, `updatedAt` | Mongoose timestamps. |

**Indexes:** unique `name`, unique `slug`, plus default `_id`.

**Relationships:** referenced by `Post.category`.

**Delete behavior:** category deletion is refused with HTTP 409 while any post references it, including drafts. There is no automatic reassignment or cascade.

## Post Collection

Model: `Post` (`posts` collection).

| Field | Type and rules |
| --- | --- |
| `title` | Required trimmed string, 3–150 characters. |
| `slug` | Required unique slug generated when the post is created. |
| `content` | Required trimmed string. |
| `excerpt` | Optional for drafts; required when published; at most 300 characters. |
| `featuredImage` | Optional HTTP/HTTPS URL. |
| `author` | Required ObjectId reference to `User`. |
| `category` | Required ObjectId reference to `Category`. |
| `tags` | String array; trimmed, lowercased, deduplicated, defaults to `[]`, maximum 10 entries. |
| `status` | `draft` or `published`; defaults to `draft`. |
| `publishedAt` | Optional date set on first publication. |
| `viewCount`, `likesCount` | Numbers, both default to `0`; maintained by service operations. |
| `createdAt`, `updatedAt` | Mongoose timestamps. |

**Indexes:** unique `slug`; `{ status: 1, publishedAt: -1 }`; `{ category: 1, status: 1 }`; `{ tags: 1 }`; `{ author: 1, status: 1 }`; text index on `{ title, excerpt, content }` with weights 10, 5, and 1 respectively; default `_id`.

**Relationships:** `author` references User; `category` references Category. Comments and likes reference the post from their own collections.

**Delete/deactivation:** deleting a post through the API explicitly deletes its comments and likes, then the post. Deactivating its author does not delete or alter the post; it temporarily removes that published post from public visibility and interactions. Draft visibility remains governed by the draft author/admin rule.

## Comment Collection

Model: `Comment` (`comments` collection; source file is `src/models/Comments.ts`).

| Field | Type and rules |
| --- | --- |
| `content` | Required trimmed string, 1–1000 characters. |
| `author` | Required ObjectId reference to `User`. |
| `post` | Required ObjectId reference to `Post`. |
| `createdAt`, `updatedAt` | Mongoose timestamps. |

**Indexes:** `{ post: 1, createdAt: -1 }` supports listing newest comments first; default `_id`.

**Relationships and deletion:** a comment belongs to one user and one post. Post deletion through the service deletes associated comments. There is no cascade when a user is deactivated; comments remain stored.

## Like Collection

Model: `Like` (`likes` collection).

| Field | Type and rules |
| --- | --- |
| `user` | Required ObjectId reference to `User`. |
| `post` | Required ObjectId reference to `Post`. |
| `createdAt` | Creation timestamp; no `updatedAt`. |

**Indexes:** unique compound `{ user: 1, post: 1 }` prevents duplicate likes by the same user on one post; default `_id`.

**Relationships and deletion:** a like links one user and one post. Post deletion through the service deletes its likes. Author deactivation preserves likes; while inactive, like/unlike actions on that author's published post return 404. Reactivation restores normal actions.
