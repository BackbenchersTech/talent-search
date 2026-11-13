# Agent guidelines

## Naming: Clerk ids vs database ids

- Any variable holding a Clerk id is named `clerkUserId` or `clerkOrgId`, even in files where the database id never appears.
- Database ids get the plain names `userId` and `orgId`.
- Never use a plain `userId` or `orgId` for a Clerk value, including when destructuring Clerk's `auth()`:

  ```ts
  const { userId: clerkUserId, orgId: clerkOrgId } = await auth();
  ```
