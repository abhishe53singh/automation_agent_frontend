"use client";

import * as React from "react";
import { ImageUp, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { avatarUrl, type User } from "@/modules/auth/schemas";
import { isApiError } from "@/shared/lib/api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui";
import { Avatar } from "@/shared/ui/Avatar";

import { useUpdateAvatar } from "../hooks";

import { AdminStatusControl } from "./AdminStatusControl";

/**
 * Profile card (.agent/phase_2.txt item 17): the profile picture (editable)
 * plus the account fields, which are informational only.
 */
export function ProfileCard({ user }: { user: User }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your account details as stored on the server.</CardDescription>
      </CardHeader>
      <CardContent>
        <AvatarEditor user={user} />

        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Username</dt>
            <dd className="text-sm font-medium text-foreground">{user.username}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Email</dt>
            <dd className="text-sm font-medium text-foreground">{user.email}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">User ID</dt>
            <dd className="font-mono text-xs text-muted-foreground break-all">{user.id}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Status</dt>
            <dd>
              <Badge variant={user.is_active ? "success" : "destructive"}>
                {user.is_active ? "Active" : "Deactivated"}
              </Badge>
            </dd>
          </div>
        </dl>

        {/* Admins can activate/deactivate the signed-in account (self-change is
            rejected upstream with 400; the toast explains it). */}
        <div className="mt-6 border-t border-border pt-4">
          <AdminStatusControl target={user} />
        </div>
      </CardContent>
    </Card>
  );
}

const AVATAR_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/**
 * Upload / change / remove the profile picture. The backend stores it as
 * `avatars/<user_id>_profile.<ext>` and records that relative path; the
 * sidebar avatar updates as soon as the upload succeeds.
 */
function AvatarEditor({ user }: { user: User }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const update = useUpdateAvatar();
  const src = avatarUrl(user);

  const apply = (file: File | null) => {
    if (file) {
      if (!AVATAR_ACCEPT.split(",").includes(file.type)) {
        toast.error("Choose a PNG, JPEG, WebP or GIF image.");
        return;
      }
      if (file.size > AVATAR_MAX_BYTES) {
        toast.error("The image is too large (max 2 MB).");
        return;
      }
    }
    update.mutate(file, {
      onSuccess: () => toast.success(file ? "Profile picture updated." : "Profile picture removed."),
      onError: (error) =>
        toast.error(isApiError(error) ? error.message : "Could not update the profile picture."),
    });
  };

  return (
    <div className="mb-6 flex items-center gap-4 border-b border-border pb-6">
      <Avatar
        name={user.username}
        src={src}
        size="lg"
        className="size-16 text-xl ring-1 ring-primary/40"
      />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={update.isPending && update.variables !== null}
            disabled={update.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <ImageUp aria-hidden />
            {src ? "Change picture" : "Upload picture"}
          </Button>
          {src ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={update.isPending && update.variables === null}
              disabled={update.isPending}
              onClick={() => apply(null)}
            >
              <Trash2 aria-hidden />
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">PNG, JPEG, WebP or GIF, up to 2 MB.</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Profile picture file"
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          event.target.value = "";
          if (file) apply(file);
        }}
      />
    </div>
  );
}
