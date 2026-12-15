# Build a functional blogging API that demonstrates your ability to develop a real-world backend application using Node.js, Express.js and MongoDB

- After getting the requirements, next is system design. This is acheived by Reading the brief and pull out the things the system stores. Each noun usually becomes a database collection (like a table).
# Noun	What it is	Why it exists
- User	A person with an account	Writes posts, comments, likes. Has a role (user or admin)
- Post	A blog article	The core content. Has a status (draft or published)
- Category	A topic group (e.g. "Tech")	Organises posts. Admin-managed
- Comment	A reply on a post	Links a user to a post
- Like	"User X liked Post Y"	Needs its own collection (explained below)

In plain words:

One user has many posts.
One category has many posts.
One post has many comments and many likes.
Two design decisions you must understand

# Decision 1: Reference or embed?
MongoDB lets you either put comments inside the post document (embed), or store them separately and point back with an ID (reference).
We reference, because a popular post could have thousands of comments. Embedding would make the post document huge, and you couldn't easily edit or delete a single comment.

Embed way: She write every customer's name, address, and all their debts inside one single page of her notebook, under the shop name. For small time, e dey okay. But as customers dey increase, the page go full. If she wan correct one customer's debt, she go dey search for inside the long page. And if the notebook page tear, everything don go.

Reference way: She give each customer their own card. Every card get one line: "Customer of Shop No. 12". The shop get its own file. So if Mama Nkechi wan see Chidi's debt, she just pull Chidi's card. If she wan see all customers, she go find all cards wey carry "Shop No. 12".

In MongoDB:
Embed = put the data inside the parent document.
Reference = keep the data in its own collection and store the parent's _id as a pointer.
Why we choose reference for comments

One popular post fit get 5,000 comments. If we embed them, the post document go swell like pot of beans wey pass pot. Also:

MongoDB document get a size limit (16MB).
Editing or deleting one comment go be wahala.
Every time you load the post, you go carry all 5,000 comments along even if person only wan read the article.

When do you embed, and when do you reference?
            Embed when...	                                                        Reference when...
Data small and e no go grow plenty (like tags: ["tech","life"]) 	Data fit grow without limit (comments, likes)
You always need am together with the parent	                        You need am on its own (edit or delete one comment)
E no get life outside the parent	                                Many things dey point to am (many posts to one category)

# Decision 2: Why a separate Likes collection?
The brief says "a user must not like the same post twice." If likes were an array inside the post, you'd have to scan it every time. With a separate collection, we add a unique index on (user, post), so the database itself refuses duplicates. This is more reliable than checking in code, especially when two requests arrive at the same moment.

One more thing to notice: deleted data

The brief asks what happens when a user, post or category is deleted. We'll decide properly when we build the models, but keep this thought: deactivate users instead of deleting them (the brief literally says "deactivate and reactivate"), so their posts don't become orphaned.

Imagine say na election day, and the rule be: one person, one vote.

The "check in code" way: The polling officer dey look the voters' register with eye: "Has this person voted before?" If no, he go let the person vote. E dey work when queue small. But when plenty people rush the same time, two officers fit check the same name at the same moment, both see "never vote", and the same person vote twice. Na wetin we call a race condition.

The unique index way: Na the BVAS machine with fingerprint. The machine itself no go allow the same fingerprint twice. E no matter how many people rush, e no matter which officer dey there. The machine just reject the second one.

What this means for likes

If likes dey as an array inside the post, you must check the array in your code before you add (the eye-checking officer). Two fast clicks or a double request fit enter together and make duplicates. The brief even warns: "Repeated requests must not accidentally create duplicate like records."

So we make Like its own collection, one record = "this user liked this post", and we put BVAS on it:

js
likeSchema.index({ user: 1, post: 1 }, { unique: true });

This line says: "the pair (user, post) must be unique." User A can like Post 1 and Post 2, and User B can like Post 1, but User A cannot like Post 1 twice. The database itself refuses, whatever your code does.

When a duplicate try to enter, MongoDB throws error code 11000. We catch am and return a friendly 409 Conflict: "You don already like this post."

When do you use unique index?

Anywhere the rule be "only once": email for registration, category names, slugs, and likes.

-------------------------------------------------------------------------------------------------------------------------------------

# Day 1 Feature 1 is project setup, server, database connection and models.

2. Create the project folder and start Git:

git init
npm init -y

git init starts version control. The brief wants regular commits, not one big upload at the end.
npm init -y creates package.json, the file that lists your project's dependencies.

3. Create .gitignore BEFORE your first commit.
Create a file named .gitignore in the root of the folder with this content:

node_modules
dist
.env

Why this matters for security: .env will hold your database password and JWT secret. The brief says never to submit secrets. Once a secret is committed to GitHub, it stays in the history even if you delete the file later, so we block it from day one.

4. Install the packages.

Runtime packages (the app needs these to run):

npm install express mongoose dotenv
Package	What it does
express	The web framework that handles routes and requests
mongoose	Connects Node to MongoDB and defines our schemas
dotenv	Loads secrets from the .env file into the app

Development packages (needed only while building):

npm install -D typescript tsx @types/node @types/express

Package	        What it does
typescript	The TypeScript compiler
tsx	Runs .ts files directly and restarts on changes, so no manual compiling while developing
@types/node, @types/express	Type definitions. These tell TypeScript what Node and Express functions look like

# Step 2.2: Configure TypeScript and organise the folders
Why?
TypeScript needs rules. tsconfig.json tells the compiler how strict to be and where your code lives and goes.
Folders give each job a home. The brief says not to put everything in one file. Each folder has one responsibility, so when something breaks, you know where to look.
Where and when?

At the root of blog-api, right after installing packages and before writing any real code.

How

1. Create tsconfig.json in the root with this content:

json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}

What the important lines mean:

Setting	                            Meaning
rootDir: "src"	        Our TypeScript code lives in src
outDir: "dist"	        The compiled JavaScript goes into dist (this is what runs in production, and it's already in .gitignore)
strict: true	        TypeScript catches the most mistakes. It feels annoying at first but saves you from bugs
module: "commonjs"	    Keeps imports simple, with no .js extension headaches

2. Add scripts to package.json. Find the "scripts" section and replace it with:

json
"scripts": {
  "dev": "tsx watch src/server.ts",
  "build": "tsc",
  "start": "node dist/server.js"
},
npm run dev is for development (auto-restarts when you save)
npm run build compiles TypeScript into dist
npm start runs the compiled code. This is what Railway will use later

3. Create the folder structure (this works in Git Bash, Mac and Linux terminals; on Windows PowerShell, create the folders manually or use Git Bash):

bash
mkdir -p src/config src/controllers src/models src/routes src/middlewares src/services src/utils src/validators src/types tests

What each folder is for:

Folder	                        Job
config	            Database connection and environment settings
models	            Mongoose schemas (User, Post, etc.)
routes	            Which URL calls which controller
controllers	        Handle the request and send the response
services	        Business logic (the "real work")
middlewares	        Code that runs between request and controller (auth checks, error handling)
validators	        Rules that check incoming data
utils	            Small reusable helpers
types	            Shared TypeScript types
tests	            Automated tests

# Step 2.3: Environment variables and MongoDB Atlas
Why?
Your app needs secrets: the database password and the JWT signing key. If you write them directly in code and push to GitHub, anybody can read them. Real projects keep secrets outside the code, in environment variables.
Your app also needs a database that runs somewhere. We use MongoDB Atlas, a free cloud MongoDB. The same Atlas database will work locally and in production, so deployment gets easier later.

# Step 2.4: Connect to MongoDB and start Express
Why?
The database connection is the foundation. Nothing works without it.
We split the app into two files: app.ts (builds the Express app) and server.ts (connects to the database and starts listening). Why? Later, when we write automated tests, we need to load the app without starting a real server or touching the production database. Splitting now saves you a rewrite later.

# Step 2.5: Global error handling
Why?
The brief says: "Unhandled application errors must not crash the server" and "avoid exposing internal database errors, stack traces or sensitive server information."
Without this, a bad request (like an invalid ID) can show the client raw database errors, which tell attackers how your system works.
With one central handler, every error leaves your API in the same format, so the frontend developer always knows what to expect:

Where and when?
Before we write any feature. Every controller we write later will depend on this.

How
1. Create a custom error class. Create src/utils/AppError.ts
Why: a normal Error has only a message. We also need the HTTP status code (404, 401, 403 and so on). Later we'll write things like throw new AppError("Post not found", 404), and the handler will know exactly what to send.

2. Create an async wrapper. Create src/utils/asyncHandler.ts
Why: controllers that use async/await can fail. This wrapper catches any failure and passes it to our error handler through next. It saves us from writing try/catch in every controller. We'll use it from the next step onward.

3. Create the error middlewares. Create src/middlewares/error.middleware.ts
How to read this: the handler checks what kind of error arrived, picks the right status code and a friendly message, and never sends internal details in production.

4. Plug them into src/app.ts. The order is important: the error handlers go after all the routes.
Why the order matters: Express reads middleware from top to bottom. If notFound is placed first, it would catch every request before the real routes get a chance.

5. Catch crashes outside Express. Add this at the bottom of src/server.ts
This logs promise errors nobody caught. For uncaughtException, we log and exit because the app is in an unknown state; Railway restarts it automatically.

6. Test it.

Test A, a route that does not exist. Open http://localhost:5000/api/nothing
Test B, a deliberate crash. Temporarily add this above the notFound line in app.ts:

ts
app.get("/api/test-error", () => {
  throw new Error("Secret database detail");
});

Open /api/test-error. In development you'll see the stack. Now set NODE_ENV=production in .env, restart, and open it again. You should see only "Something went wrong", and no secret message. That's the protection working.