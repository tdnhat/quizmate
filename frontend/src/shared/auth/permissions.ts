import type { UserRole } from '@/shared/types/enums';

export interface RoleBearer {
	role?: string | null;
	personas?: string[];
}

export function hasRole(user: RoleBearer | null | undefined, role: UserRole): boolean {
	return user?.role === role || user?.personas?.includes(role) === true;
}

export function isAdmin(user: RoleBearer | null | undefined): boolean {
	return hasRole(user, 'Admin');
}
