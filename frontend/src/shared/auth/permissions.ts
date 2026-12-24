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

export function activePersona(
	user: (RoleBearer & { defaultPersona?: string | null }) | null | undefined,
) {
	const available = (['Teacher', 'Parent', 'Student', 'Admin'] as const).filter((role) =>
		hasRole(user, role),
	);
	return available.find((role) => role === user?.defaultPersona) ?? available[0] ?? 'Student';
}
