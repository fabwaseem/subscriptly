"use client";

import { createAuthClient } from "better-auth/react";

/** Client-side Better Auth bindings. Uses the default /api/auth base path. */
export const authClient = createAuthClient();

export const { useSession, signIn, signUp, signOut, getSession } = authClient;
