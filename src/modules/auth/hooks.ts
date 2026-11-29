"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { clearSurfaceColors } from "@/shared/lib/surfaceColors";

import { googleLogin, login, logout, signup } from "./api";
import { getSession, userKeys } from "@/modules/users/api";
import type { AuthSession, User } from "./schemas";

/**
 * Session hooks (.agent/phase_2.txt items 15-18). Mutations invalidate through
 * an explicit map — no component-level refetching
 * (.agent/API_CONTEXT.txt §3).
 */

/**
 * The signed-in user, or null. A signed-out visitor resolves, it does not throw.
 *
 * The cache under `userKeys.session` ALWAYS holds the full `/api/session`
 * response `{ user, expires_at }`: `useSessionQuery` (users module) shares the
 * key and reads `.user`. Storing a bare User here made that read undefined, so
 * the Profile page randomly said "No active session" while signed in.
 */
export function useSession() {
  return useQuery({
    queryKey: userKeys.session,
    queryFn: ({ signal }) => getSession(signal),
    select: (session): User | null => session.user,
    staleTime: 60_000,
  });
}

/** Cache value for the session key (same shape as GET /api/session). */
function sessionCache(session: AuthSession | null) {
  return { user: session?.user ?? null, expires_at: session?.expires_at ?? null };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (session) => {
      queryClient.setQueryData(userKeys.session, sessionCache(session));
      queryClient.invalidateQueries({ queryKey: userKeys.me });
    },
  });
}

export function useSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signup,
    onSuccess: (session) => {
      queryClient.setQueryData(userKeys.session, sessionCache(session));
      queryClient.invalidateQueries({ queryKey: userKeys.me });
    },
  });
}

/** Exchange a Google ID token (from Google Identity Services) for a session. */
export function useGoogleLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idToken: string) => googleLogin(idToken),
    onSuccess: (session) => {
      queryClient.setQueryData(userKeys.session, sessionCache(session));
      queryClient.invalidateQueries({ queryKey: userKeys.me });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      // The session is gone server-side: drop every cached response.
      queryClient.setQueryData(userKeys.session, sessionCache(null));
      queryClient.removeQueries();
      // The next person on this browser starts from the stock colors.
      clearSurfaceColors();
    },
  });
}
