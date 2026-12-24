# Project 100: Blog API

A revision guide for the backend features: project setup, Express startup, MongoDB connection, shared error handling, and Mongoose models. The examples below describe the current code in this repository, not a future version of it.

## Project Status

Currently present:

- TypeScript project configuration and `dev`, `build`, and `start` scripts.
- Environment loading and required-variable checks.
- MongoDB connection helper, Express app, health route, and error middleware.
- User, Category, Post, Comment, and Like models, plus slug helpers.
- `src/scratch.ts`, a manual integration exercise that connects to Atlas and creates/deletes sample data.

Not present yet:

- Controllers, feature routes, authentication/JWT handling, request validators, or automated tests. The `tests/` folder is empty.
- The planned rule that blocks category deletion while posts use it, or automatic cleanup of a post's comments and likes. A Mongoose model does not perform those actions by itself.
- A request-body safeguard for `role`. The User schema defaults `role` to `user`, but future registration code must avoid copying a client-provided role into a new user.

`src/app.ts` currently includes `/api/test-error`, which deliberately throws an error. It is useful for checking the error handler, but should not be treated as a real feature route.

## Logout behaviour

This API uses stateless JWTs. `POST /api/auth/logout` increments the user's `tokenVersion`, invalidating every existing token for that account. This is logout-everywhere, not single-device logout.

Single-device logout would require a sessions collection or token blacklist. Those approaches are more complex, so the current project uses the simpler logout-everywhere design.

## 1. `tsconfig.json`

### Why, where, and when

This root-level file tells the TypeScript compiler what language features to accept, how strict its checks should be, and where compiled JavaScript should go. `npm run build` reads it through `tsc`.

### Settings, block by block

- `target: "ES2022"`: emit JavaScript using modern ES2022 features. It does not choose the module system.
- `module: "commonjs"`: compile imports/exports to Node's CommonJS `require`/`exports` style. This agrees with `package.json`'s `"type": "commonjs"`.
- `rootDir: "src"`: source files are expected under `src`.
- `outDir: "dist"`: compiled `.js` files are written under `dist`, preserving their relative paths. For example, `src/server.ts` becomes `dist/server.js`.
- `strict: true`: turns on TypeScript's strict family of checks, including checks that make `null`/`undefined` handling and implicit types safer. It does not guarantee there are no runtime bugs.
- `esModuleInterop: true`: makes common default imports from CommonJS packages work naturally, such as `import express from "express"`.
- `skipLibCheck: true`: skips type-checking declaration files belonging to dependencies. Your own TypeScript is still checked.
- `resolveJsonModule: true`: allows importing JSON files as modules. No current source file needs this setting yet.
- `include: ["src", "src/scratch.ts"]`: includes TypeScript under `src` and also explicitly names `src/scratch.ts`. Since `scratch.ts` is already inside `src`, that second entry is redundant; it does not mean there are two copies.

### JavaScript and TypeScript

JavaScript does not have a `tsconfig.json`; Node runs JavaScript directly. TypeScript uses this file to decide how to check and emit JavaScript. The source remains `.ts`; `tsc` produces the runnable `.js` files in `dist`.

### Connections and removal

`npm run build` invokes `tsc`, and `tsc` uses this file automatically. If removed, the compiler uses defaults or reports configuration-related behavior; your intended strict checks and `dist` output are no longer reliably configured.

## 2. `package.json` scripts and types packages

### Why, where, and when

`package.json` is at the project root. It records the project metadata and packages. npm reads its `scripts` whenever you run `npm run ...` (or `npm start`).

### Scripts

- `"dev": "tsx watch src/server.ts"`: `tsx` runs the TypeScript entry point without a separate compile step. `watch` restarts it when files change. This is a development convenience, not the production command.
- `"build": "tsc"`: checks and compiles the project according to `tsconfig.json`.
- `"start": "node dist/server.js"`: runs the compiled JavaScript, the expected production-style path after a successful build.

This split is like practicing in the school workshop with quick feedback (`dev`), then preparing the finished machine for the client (`build` and `start`).

### Dependencies

- Runtime dependencies: `express` handles HTTP; `mongoose` handles MongoDB models/connections; `dotenv` loads `.env`; `bcryptjs` hashes and compares passwords; `slugify` creates URL-friendly slugs.
- Development dependencies: `typescript` provides `tsc`; `tsx` runs `.ts` during development; `@types/node` describes Node APIs; `@types/express` describes Express APIs.

A type package is like a labelled map of a library's functions: it lets TypeScript know what `Request`, `Response`, `process`, and similar APIs look like. It does not add those APIs at runtime. `bcryptjs` supplies its own TypeScript types in the installed version, so this project has no separate `@types/bcryptjs` dependency.

### JavaScript and TypeScript

The npm scripts are ordinary strings and work the same in either project. In a JavaScript project, `dev` could run `node` on a `.js` entry; here `tsx` is needed to execute `.ts` directly. `tsc` is the TypeScript-to-JavaScript build step.

### Connections and removal

npm uses this file to install packages and run the scripts. Removing a script means its corresponding npm command stops working. Removing a runtime dependency can break imports at app startup; removing a development type package can cause TypeScript errors even if the package's runtime JavaScript remains installed.

## 3. `src/config/env.ts`

### Why, where, and when

This is the single place that loads and checks environment settings. It runs as soon as a file imports `env`, because ES module imports execute the imported module before the caller continues.

### How it works

1. `dotenv.config()` reads `.env` and copies its values into `process.env`.
2. `required` lists `MONGODB_URI` and `JWT_SECRET`. `as const` tells TypeScript to preserve those literal strings as a readonly tuple, rather than widening them to a general `string[]`.
3. The loop checks each required key. If one is missing or empty, it throws immediately, so the app does not continue with broken configuration.
4. The exported `env` object gives the rest of the app one typed place to read settings. `??` means “use the fallback only when the left side is `null` or `undefined`”; unlike `||`, it does not replace an empty string.
5. `Number(process.env.PORT) || 5000` converts the environment string to a number and falls back to port 5000 if the result is falsy.
6. `process.env.MONGODB_URI as string` is a type assertion: it tells TypeScript to treat the value as a string after the earlier runtime check. `as string` does not validate or convert it at runtime; the loop is what performs the real check.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const port = Number(process.env.PORT) || 5000;` | `port: Number(process.env.PORT) || 5000,` inside an exported object; TypeScript infers the resulting value as a number. |
| `const required = ["MONGODB_URI", "JWT_SECRET"];` | `const required = ["MONGODB_URI", "JWT_SECRET"] as const;` preserves the exact allowed key names for checking. |
| `mongoUri: process.env.MONGODB_URI` | `mongoUri: process.env.MONGODB_URI as string` asserts a more specific type after the runtime validation. |

### Connections and removal

`db.ts`, `server.ts`, and `error.middleware.ts` import `env`. `scratch.ts` imports it too. Without this module, callers lose the shared config; without its fail-fast checks, a missing secret or database URI may fail later and less clearly. Keep real secret values out of source control; `.gitignore` excludes `.env`.

## 4. `src/config/db.ts`

### Why, where, and when

This module owns connecting Mongoose to MongoDB. `server.ts` calls `connectDB()` before opening the HTTP port, so requests do not start arriving while the database is unavailable.

### How it works

- Imports Node's DNS module, Mongoose, and the checked `env` object.
- If `env.nodeEnv` is `development`, it sets public DNS servers. Production does not execute this branch.
- `connectDB` is an async arrow function returning `Promise<void>`: it completes asynchronously and is not intended to return a useful value.
- `await mongoose.connect(env.mongoUri)` waits until Mongoose connects.
- On success it logs a message. On failure it logs the error and calls `process.exit(1)`, ending startup with a failure status.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const connectDB = async () => { await mongoose.connect(uri); };` | `export const connectDB = async (): Promise<void> => { ... };` declares the async function's result type. |
| `const uri = process.env.MONGODB_URI;` | `env.mongoUri` comes from one checked config module and is asserted to be a `string`. |

`Promise<void>` means “a promise that resolves without a meaningful returned value.” `async` already creates a Promise at runtime; the annotation helps TypeScript check how callers use it.

### Connections and removal

`server.ts` imports and awaits `connectDB`; `scratch.ts` makes its own direct Mongoose connection instead. Removing this module breaks normal server startup and removes the development-only DNS adjustment.

## 5. `src/utils/AppError.ts`

### Why, where, and when

This utility defines an application error that carries an HTTP status code as well as a message. A controller can later throw one for expected cases such as “post not found”; the global handler can distinguish it from an unexpected programming/database failure.

### How it works

- `class AppError extends Error` inherits standard JavaScript error behavior.
- `public statusCode: number` declares a public numeric property.
- The constructor takes typed `message` and `statusCode` parameters, calls `super(message)` to initialize `Error`, stores the status, and captures a useful stack trace.
- `export` makes the class available to other modules.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `class AppError extends Error { constructor(message, statusCode) { super(message); this.statusCode = statusCode; } }` | The parameters and property have `string`/`number` types, so a caller cannot accidentally pass a non-number status without a type error. |

### Connections and removal

`error.middleware.ts` imports and checks `AppError`. Future controllers can import it to report expected HTTP errors. If removed, those imports fail and the global handler loses its dedicated handling for these errors.

## 6. `src/utils/asyncHandler.ts`

### Why, where, and when

This reusable wrapper is intended for future async Express controllers. It catches rejected controller promises and forwards the error to Express with `next`, avoiding repeated `try/catch` blocks. There are no controllers using it yet.

### How it works

- Imports Express request, response, next-function, and handler types.
- `fn` is typed as a function receiving `(req, res, next)` and returning `Promise<unknown>`.
- The outer function returns an Express `RequestHandler`.
- `Promise.resolve(...).catch(next)` forwards a rejection into the error middleware chain.

`unknown` means “a value exists, but code must narrow/check it before using it.” It is safer than `any`, which allows unchecked operations. Here the promise result is not used, so its value is not important.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);` | The function parameter and returned Express handler are explicitly typed, and the async result is `Promise<unknown>`. |

A generic such as `Schema<IUser>` (used in models) is a reusable type that accepts another type as its input. Here `RequestHandler` is an Express-provided type rather than a generic written by this project.

### Connections and removal

It imports only Express types and is designed to connect future controllers to `error.middleware.ts`. Removing it would require controllers to handle rejected promises another way; currently no route depends on it.

## 7. `src/middlewares/error.middleware.ts`

### Why, where, and when

This file provides the not-found middleware and the global error formatter. `app.ts` registers them after routes. Express middleware runs in registration order, like people joining one danfo queue: an earlier handler gets its chance before the later one.

### How it works

- `notFound` creates a 404 `AppError` containing the method and URL, then passes it to `next`.
- `errorHandler` has four parameters, which is how Express recognizes an error-handling middleware.
- It starts with a generic 500 response, then recognizes application errors, Mongoose validation errors, invalid ObjectId cast errors, MongoDB duplicate-key errors (`11000`), and invalid JSON parse errors.
- For a duplicate key, `err.keyValue ?? {}` safely falls back if the value is absent; `[0] ?? "field"` supplies a fallback field name.
- A 500 is logged for server-side debugging.
- The JSON response is consistent: `success: false` plus a message. Stack details are included only in development using a conditional object spread.

Important current-code note: `err` and one mapped error value use `any`. `any` switches off type safety for that value. `unknown` is usually safer, but code then needs to narrow the value before accessing properties. This guide reports the current code and does not change it.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `function notFound(req, res, next) { next(new AppError("Not found", 404)); }` | Parameters use Express's `Request`, `Response`, and `NextFunction` types. `_res` communicates that the parameter is intentionally unused. |
| `function errorHandler(err, req, res, next) { ... }` | The same function is typed, but `err: any` remains permissive and untyped in practice. |

### Connections and removal

Imports `AppError` and `env`; `app.ts` imports both middleware functions. Without `notFound`, unmatched routes do not get this deliberate 404 shape. Without `errorHandler`, forwarded errors lack the common response handling and production stack suppression.

## 8. `src/app.ts`

### Why, where, and when

This file constructs and exports the Express app, but does not open a port or connect to MongoDB. That separation lets tests import the app without starting a server. (There are no automated tests yet, but the structure is ready for them.)

### How it works

1. `express()` creates the app.
2. `express.json()` parses incoming JSON request bodies.
3. `/api/health` returns a simple success response.
4. `/api/test-error` deliberately throws a normal error for checking error handling.
5. `notFound` and then `errorHandler` are registered last. The not-found handler forwards an error, allowing the error handler to format it.
6. `export default app` lets `server.ts` import the configured app.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `app.get("/api/health", (req, res) => res.json({ success: true }));` | `(_req: Request, res: Response)` types the Express callback arguments. The underscore prefix is a naming convention for an intentionally unused parameter. |
| `module.exports = app;` | `export default app;` uses TypeScript/ES module syntax and compiles to CommonJS due to `module: "commonjs"`. |

### Connections and removal

Imports Express types/functions and the error middleware. `server.ts` imports the app. If removed, server startup has no configured Express app; if this file started listening itself, importing it for tests would also start a real server, which is why the responsibilities stay split.

## 9. `src/server.ts`

### Why, where, and when

This is the process entry point used by `npm run dev` and, after building, `npm start`. It performs startup work: connect first, then listen for HTTP traffic.

### How it works

- Imports the configured app, `env`, and `connectDB`.
- `startServer` is async. It waits for the database connection, then calls `app.listen(env.port, ...)`.
- It registers `unhandledRejection` and `uncaughtException` process listeners. The first logs an unhandled rejected promise. The second logs an uncaught exception and exits because the process may no longer be in a trustworthy state.
- `startServer()` is called to begin startup.

### JavaScript and TypeScript

The current function relies on TypeScript inference for its parameters and return type. In JavaScript it would look the same after removing TypeScript-only annotations elsewhere. `async`/`await` are JavaScript features; TypeScript checks their types and compiles the file according to the config.

### Connections and removal

Imports `app`, `env`, and `connectDB`. If removed, the app may still be constructible but nothing starts listening, and no startup database connection occurs.

## 10. `src/utils/slug.ts`

### Why, where, and when

This helper keeps slug creation in one reusable place. Categories use a readable slug; posts use a readable slug with a random suffix to reduce collisions.

### How it works

- `toSlug(text: string): string` calls `slugify` with lowercase, strict-character, and trim options.
- `toUniqueSlug` adds six hexadecimal characters from three random bytes. Three bytes contain 24 random bits, rendered as six hex characters.
- Both exported functions accept and return strings.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const toSlug = text => slugify(text, options);` | `(text: string): string` checks both the input and result contract. |
| `const toUniqueSlug = text => ...;` | The annotated arrow function is still JavaScript syntax after TypeScript removes its type annotations. |

### Connections and removal

Imports `slugify` and Node's `crypto`; `Category.ts` imports `toSlug`, while `Post.ts` imports `toUniqueSlug`. Removing it breaks both model imports and their slug generation.

## 11. `src/models/User.ts`

### Why, where, and when

The User model describes account documents and password behavior. It is the foundation for future registration, login, and authorization features; those routes are not implemented yet.

### How it works

- `UserRole = "user" | "admin"` is a union type: only those two string values are accepted by TypeScript where this type is used. This is a compile-time rule, not a request-body security check.
- `IUser` describes user data; `?` on a property means it may be absent. `IUserMethods` describes the instance method.
- `UserModel` supplies Mongoose's model type with the document shape and method shape.
- `new Schema<IUser, UserModel, IUserMethods>(...)` tells Mongoose/TypeScript what document and model types are expected. This is an example of a generic: a type parameter passed into a reusable type.
- Schema rules validate name/email/password, hide password from ordinary queries with `select: false`, and set role and activity defaults.
- `{ timestamps: true }` asks Mongoose to maintain `createdAt` and `updatedAt`.
- The `toJSON` transform removes password and internal `__v` from serialized output. `Record<string, unknown>` means an object with string keys and values not assumed to be a particular type.
- The pre-save hook hashes a password only if it changed. The `12` is the bcrypt work factor.
- `comparePassword` compares a candidate password to the saved hash and returns `Promise<boolean>`.
- `model<IUser, UserModel>(...)` creates and exports the model.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const role = "user";` | `type UserRole = "user" | "admin";` restricts values to those literal choices at compile time. |
| `const schema = new Schema(definition);` | `new Schema<IUser, UserModel, IUserMethods>(definition)` connects the schema to document, model, and method types. |
| `async comparePassword(candidate) { ... }` | `candidatePassword: string` and `Promise<boolean>` describe the input and async result. |

### Connections and removal

Imports Mongoose and `bcryptjs`; `src/scratch.ts` imports `User`. Future auth services/controllers will need it. Removing it breaks those imports and removes the password hooks and account schema. The schema default does not replace server-side request whitelisting: future registration code must set or allowlist fields and must not trust a submitted role.

## 12. `src/models/Category.ts`

### Why, where, and when

This model defines categories used to organize posts. It owns category name/description/slug validation, not category routes or deletion policy.

### How it works

- `ICategory` describes fields. `description?: string` is optional; timestamps are included in the interface because Mongoose adds them with the schema option.
- `Schema<ICategory>` connects the document shape to the schema.
- Name is required, unique, trimmed, and length-limited. Description is optional. Slug is required and unique.
- The `pre("validate")` hook regenerates the slug when the name changes, before validation checks the document.
- The model is exported as `Category`.

### JavaScript and TypeScript

In JavaScript, the interface and generic disappear: `new Schema({ ... })`. TypeScript's `ICategory` and `Schema<ICategory>` help catch misspelled or wrong-shaped data during development. `?` marks an optional property.

### Connections and removal

Imports Mongoose and `toSlug`; `src/scratch.ts` imports it. `Post.ts` references its model name (`"Category"`) through a MongoDB ObjectId reference, but does not import the Category model directly. Removing it breaks category persistence and slug generation. Blocking deletion while posts reference it remains planned behavior, not code in this model.

## 13. `src/models/Post.ts`

### Why, where, and when

This model defines blog articles, their author/category references, publishing rules, counters, and query indexes.

### How it works

- `PostStatus = "draft" | "published"` limits the status type to those values.
- `IPost` describes fields. `excerpt`, `featuredImage`, and `publishedAt` are optional. `Types.ObjectId` describes MongoDB ID values in TypeScript. In the schema definition, `Schema.Types.ObjectId` tells Mongoose what database field type to create; the two similar spellings serve different purposes.
- `author` and `category` store ObjectId references to User and Category, rather than copying whole documents into the post.
- Excerpt is required when `status` is `published`; the function checks the document's current status. Drafts can omit it.
- Tags are trimmed, lowercased, deduplicated, default to an empty array, and limited to ten.
- `pre("validate")` creates a unique slug only for a new post, which means later title edits do not regenerate it.
- `pre("save")` records `publishedAt` the first time status is changed to published and no publish date exists.
- Indexes support common status/date, category/status, tags, and author/status lookups. The text index searches title, excerpt, and content with higher weighting for title.
- `viewCount` and `likesCount` default to zero. This schema does not automatically increment them; future controller/service code must maintain them.

### JavaScript and TypeScript

| Plain JavaScript | This TypeScript project |
| --- | --- |
| `const status = "draft";` | `type PostStatus = "draft" | "published";` gives a two-value compile-time union. |
| `author: mongoose.Types.ObjectId` in documentation/comments | `author: Types.ObjectId` types the property; `Schema.Types.ObjectId` configures the Mongoose field. |
| `const schema = new Schema(definition);` | `new Schema<IPost>(definition)` checks document properties against `IPost`. |

### Connections and removal

Imports Mongoose and `toUniqueSlug`; `src/scratch.ts` imports the model. Its references point to User and Category by model name. Removing it breaks post storage and the corresponding slug behavior. Automatic cleanup of comments/likes when a post is deleted is not implemented here.

## 14. `src/models/Comments.ts`

### Why, where, and when

This separate collection stores each comment as its own document, referencing its author and post. This avoids an unbounded comments array inside a post and allows comments to be queried independently.

### How it works

- `IComment` describes content, author/post IDs, and timestamps.
- `Schema<IComment>` types the schema. `Schema.Types.ObjectId` plus `ref` creates references to User and Post; it does not automatically copy those records into the comment.
- Content is required, trimmed, and length-limited.
- Timestamps are enabled.
- The compound index `{ post: 1, createdAt: -1 }` supports listing a post's comments newest-first.
- The exported model is named `Comment`, although the filename is `Comments.ts` (plural).

### JavaScript and TypeScript

JavaScript would define the same schema without `IComment` or `<IComment>`. TypeScript's `Types.ObjectId` describes the in-memory ID type, while `Schema.Types.ObjectId` defines the persisted schema field type.

### Connections and removal

Imports Mongoose types only and exports `Comment`. No current source file imports it. Future comment routes/services will. Removing it prevents independent comment storage. Deleting a post does not automatically delete comments in this current code.

## 15. `src/models/Like.ts`

### Why, where, and when

Each like is its own document linking one user and one post. This models the relationship directly and lets MongoDB enforce “one like per user per post,” even when simultaneous requests race.

### How it works

- `ILike` types the user/post ObjectIds and creation time.
- The schema requires references to User and Post.
- Timestamps keep `createdAt` but disable `updatedAt`, because a like record does not need an edit timestamp.
- The unique compound index `{ user: 1, post: 1 }` prevents duplicate pairs in MongoDB. If duplicate data is attempted, MongoDB normally reports duplicate-key code `11000`, which the global error middleware maps to HTTP 409.

### JavaScript and TypeScript

JavaScript would create the same `Schema` and index without `ILike` or `<ILike>`. TypeScript checks that the model's document shape uses ObjectIds for both references.

### Connections and removal

Imports Mongoose and exports `Like`; `src/scratch.ts` imports it. Future like routes/services will use it. Removing it loses the database-backed uniqueness rule. The model does not itself update `Post.likesCount`; application logic must do that consistently.

## TypeScript Quick Reference

- **Type annotation:** `name: string` tells TypeScript the expected kind of value. It is removed when compiling to JavaScript.
- **`interface`:** describes an object's shape, such as `IUser`.
- **`type`:** creates an alias or union, such as `UserRole` and `PostStatus`.
- **Union:** `"user" | "admin"` means one of those exact values, not any string.
- **Optional `?`:** `description?: string` means the property may be missing/undefined.
- **Generic:** `Schema<IUser>` passes a type into a reusable schema type so it can check a particular document shape.
- **`Promise<void>`:** asynchronous work that resolves without returning a useful value.
- **`as const`:** preserves exact literal values and readonly tuple behavior.
- **`as string`:** compile-time assertion only; it does not convert or validate the runtime value.
- **`Types.ObjectId`:** TypeScript's Mongoose ObjectId value type. `Schema.Types.ObjectId` is used in schema definitions.
- **`??`:** fallback only for `null`/`undefined`; `||` falls back for every falsy value, including `""`, `0`, and `false`.
- **`any`:** permits unchecked property access and operations. **`unknown`:** requires a check/narrowing before use. Prefer `unknown` for untrusted error values when practical.
- **`import` / `export`:** share code between modules. `import type` / `export type` can express type-only dependencies; current files mostly use ordinary imports, and TypeScript removes type-only usage when emitting JavaScript.

## Import and Request Maps

### Runtime request path

```text
HTTP request
    |
    v
src/server.ts -- waits for --> src/config/db.ts -- reads --> src/config/env.ts
    |
    v
src/app.ts -- express.json() parses JSON
    |
    +--> /api/health response
    +--> /api/test-error throws (deliberate test route)
    |
    +--> no route matched --> notFound --> AppError --> errorHandler --> JSON error
    |
    +--> forwarded async controller error (future) --> errorHandler
```

### Import connections

```text
package.json scripts --> src/server.ts
src/server.ts --> src/app.ts
src/server.ts --> src/config/env.ts
src/server.ts --> src/config/db.ts --> src/config/env.ts
src/app.ts --> src/middlewares/error.middleware.ts
src/middlewares/error.middleware.ts --> src/utils/AppError.ts
src/middlewares/error.middleware.ts --> src/config/env.ts
src/utils/asyncHandler.ts --> Express types (future controllers will import this helper)
src/models/Category.ts --> src/utils/slug.ts
src/models/Post.ts --> src/utils/slug.ts
src/models/User.ts --> Mongoose + bcryptjs
src/models/Category.ts, Post.ts, Comments.ts, Like.ts --> Mongoose
src/scratch.ts --> env + Mongoose + User/Category/Post/Like
Post and Comment schemas --reference by model name--> User/Category/Post records
Like schema --reference by model name--> User/Post records
```

`tsconfig.json` controls TypeScript compilation; it is not an application runtime import. The current `tests/` folder is empty, so this map describes the app and manual scratch flow, not an automated test flow.
