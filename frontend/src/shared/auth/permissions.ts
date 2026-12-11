import type { UserRole } from '@/shared/types/enums';

export interface RoleBearer {
	role?: string | null;
}

export function hasRole(user: RoleBearer | null | undefined, role: UserRole): boolean {
	if (!user?.role) return false;
	return user.role === role;
}

export function isAdmin(user: RoleBearer | null | undefined): boolean {
	return hasRole(user, 'Admin');
}
