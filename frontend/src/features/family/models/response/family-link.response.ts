/** A parent-student link as either side sees it. */
export interface FamilyLinkResponse {
	linkId: number;
	displayName: string;
	userName: string;
	avatarUrl: string;
	linkType: 'Invited' | 'ManagedChild';
	linkedAt: string | null;
}

export interface LinkedChildResponse extends FamilyLinkResponse {
	studentId: number;
	isManagedChild: boolean;
}

export interface LinkedParentResponse extends FamilyLinkResponse {
	parentId: number;
}

export interface FamilyInviteResponse {
	linkId: number;
	inviteCode: string;
	expiresAt: string;
}
