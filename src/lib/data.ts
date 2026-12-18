export type PlatformRole =
	| 'member'
	| 'moderator'
	| 'chapter_admin'
	| 'state_admin'
	| 'super_admin';

export type MembershipStatus =
	| 'pending'
	| 'approved'
	| 'rejected'
	| 'suspended';

export type Member = {
	id: string;
	name: string;
	email: string;
	role: PlatformRole;
	chapter: string;
	membershipStatus: MembershipStatus;
	avatar?: string;
	birthday?: string | null;
	bio?: string | null;
	positionTitles?: string[];
};

export type Post = {
	id: string;
	author: string;
	role: string;
	chapter: string;
	content: string;
	createdAt: string;
	likes: number;
	comments: number;
};

export const demoMember: Member = {
	id: 'demo-member',
	name: 'Demo Member',
	email: 'member@apym.org',
	role: 'member',
	chapter: 'Abia',
	membershipStatus: 'pending',
};

export const initialPosts: Post[] = [
	{
		id: 'p1',
		author: 'APYM Secretariat',
		role: 'State Executive',
		chapter: 'Abia State',
		content:
			'Welcome to the APYM digital community. This is a shared space for announcements, constructive conversations, ideas and community updates. Let us keep our discussions respectful and focused on our mission.',
		createdAt: new Date(Date.now() - 3600000).toISOString(),
		likes: 18,
		comments: 4,
	},
	{
		id: 'p2',
		author: 'Rivers State Chapter',
		role: 'Chapter Update',
		chapter: 'Rivers State',
		content:
			'Our chapter continues to strengthen connections among members and support the forum’s objectives through collaboration, learning and community participation.',
		createdAt: new Date(Date.now() - 86400000).toISOString(),
		likes: 12,
		comments: 2,
	},
];

export const chapters = [
	'Abia',
	'Imo',
	'Anambra',
	'Rivers',
	'Lagos',
	'Abuja',
	'Ghana',
	'Dubai',
];

export const navItems = [
	['Overview', '/app'],
	['Community feed', '/app/feed'],
	['Groups', '/app/groups'],
	['Meetings', '/app/meetings'],
	['Proposals & ideas', '/app/proposals'],
	['Events', '/app/events'],
	['Members', '/app/members'],
	['Notifications', '/app/notifications'],
	['Profile', '/app/profile'],
	['Settings', '/app/settings'],
	['About developer', '/app/developer'],
] as const;

export function isPlatformAdmin(
	role?: PlatformRole,
	positionTitles?: string[],
): boolean {
	if (
		role === 'super_admin' ||
		role === 'state_admin' ||
		role === 'chapter_admin'
	) {
		return true;
	}

	const executiveTitles = [
		'National President',
		'Assistant National President',
		'President',
		'Assistant President',
		'Secretary',
		'Assistant Secretary',
		'Publicity',
		'Assistant Publicity',
		'Organising',
		'Assistant Organising',
		'Welfare',
		'Assistant Welfare',
		'Contact and Mobilization',
		'Assistant Contact and Mobilization',
		'Legal',
		'Assistant Legal',
		'Fin. Sec',
		'Assistant Fin. Sec',
		'Treasurer',
	];

	return (positionTitles || []).some((title) =>
		executiveTitles.includes(title.split(' (')[0]),
	);
}

export function canCreateGroups(role: PlatformRole): boolean {
	return isPlatformAdmin(role);
}

export function canControlMeetings(role: PlatformRole): boolean {
	return isPlatformAdmin(role);
}
