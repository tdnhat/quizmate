/** Mirrors `AppUser.DefaultAvatarPrefix` in `QuizMate.Domain/Account/Entities/AppUser.cs`. */
const DEFAULT_AVATAR_PREFIX = 'https://ui-avatars.com';

/**
 * True when the user uploaded their own picture. Mirrors `AppUser.HasDefaultAvatar`:
 * the backend refuses to delete the generated default avatar.
 */
export function hasCustomAvatar(avatarUrl: string | null | undefined): boolean {
	return !!avatarUrl && !avatarUrl.startsWith(DEFAULT_AVATAR_PREFIX);
}
