# Agent guidelines

## Naming: Clerk ids vs database ids

- Any variable holding a Clerk id is named `clerkUserId` or `clerkOrgId`, even in files where the database id never appears.
- Database ids get the plain names `userId` and `orgId`.
- Never use a plain `userId` or `orgId` for a Clerk value, including when destructuring Clerk's `auth()`:

  ```ts
  const { userId: clerkUserId, orgId: clerkOrgId } = await auth();
  ```

## Comments

- Don't add comments unless the code is genuinely hard to understand (a non-obvious reason, constraint or gotcha). Don't narrate what the code does.
- Never delete or rewrite existing comments, so context saved in them isn't lost. If code a comment describes changes, leave the comment and flag it instead.
