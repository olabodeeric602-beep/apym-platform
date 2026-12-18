import {
	createContext,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from 'react';

import type {
	SupabaseClient,
	User as SupabaseUser,
} from '@supabase/supabase-js';

import { initialPosts } from './data';
import type { Member, MembershipStatus, PlatformRole, Post } from './data';

import { supabase, supabaseReady } from './supabase';

type Store = {
	user: Member | null;
	authLoading: boolean;

	posts: Post[];
	setPosts: (posts: Post[]) => void;

	login: (email: string, password: string) => Promise<void>;

	register: (
		name: string,
		email: string,
		password: string,
		chapter: string,
	) => Promise<{ needsEmailConfirmation: boolean }>;

	updateProfile: (values: {
		name: string;
		birthday: string;
		bio: string;
	}) => Promise<void>;

	updateAccount: (values: {
		email: string;
		password: string;
	}) => Promise<{ needsEmailConfirmation: boolean }>;

	uploadAvatar: (file: File) => Promise<void>;

	logout: () => Promise<void>;

	theme: string;
	setTheme: (value: string) => void;
	colorMode: 'light' | 'dark';
	setColorMode: (value: 'light' | 'dark') => void;

	notify: (message: string) => void;
	notice: string;
};

const Ctx = createContext<Store | null>(null);

function applyTheme(value: string) {
	const root = document.documentElement;
	const namedAccents: Record<string, string> = {
		green: '#10b981',
		blue: '#38a6f4',
		violet: '#a78bfa',
		amber: '#f5bd43',
	};

	if (/^#[0-9a-f]{6}$/i.test(value)) {
		root.dataset.theme = 'custom';
		root.style.setProperty('--accent', value);
		root.style.setProperty('--accent-soft', `${value}20`);
		root.style.setProperty('--accent-border', `${value}55`);
		return;
	}

	root.dataset.theme = value;
	const accent = namedAccents[value] || namedAccents.green;
	root.style.setProperty('--accent', accent);
	root.style.setProperty('--accent-soft', `${accent}20`);
	root.style.setProperty('--accent-border', `${accent}55`);
}

function isValidRole(value: unknown): value is PlatformRole {
	return (
		value === 'member' ||
		value === 'moderator' ||
		value === 'chapter_admin' ||
		value === 'state_admin' ||
		value === 'super_admin'
	);
}

function isValidMembershipStatus(value: unknown): value is MembershipStatus {
	return (
		value === 'pending' ||
		value === 'approved' ||
		value === 'rejected' ||
		value === 'suspended'
	);
}

function createMember(authUser: SupabaseUser): Member {
	const metadata = authUser.user_metadata || {};

	return {
		id: authUser.id,
		name: metadata.full_name || authUser.email?.split('@')[0] || 'APYM Member',
		email: authUser.email || '',
		role: 'member',
		chapter: metadata.chapter || 'Abia',
		membershipStatus: 'pending',
		avatar: metadata.avatar_url || '',
		birthday: metadata.birthday || null,
		bio: metadata.bio || null,
		positionTitles: [],
	};
}

async function loadMemberProfile(authUser: SupabaseUser): Promise<Member> {
	if (!supabase) {
		throw new Error('Supabase is not configured.');
	}

	const fallback = createMember(authUser);

	const { data, error } = await supabase
		.from('profiles')
		.select(
			'id, full_name, email, role, chapter_label, avatar_url, membership_status, birthday, bio',
		)
		.eq('id', authUser.id)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!data) {
		throw new Error(
			'Your APYM profile could not be found. Please contact the administrator.',
		);
	}

	const { data: positionRows } = await supabase
		.from('member_positions')
		.select('ends_on, positions(title, scope)')
		.eq('member_id', authUser.id);

	const positionTitles =
		(positionRows || [])
			.filter(
				(row) =>
					!row.ends_on ||
					new Date(`${row.ends_on}T23:59:59`).getTime() >= Date.now(),
			)
			.flatMap((row) => {
				const position = row.positions as
					| { title: string; scope: string }
					| { title: string; scope: string }[]
					| null;
				const items = Array.isArray(position) ? position : [position];
				return items
					.filter(
						(item): item is { title: string; scope: string } =>
							Boolean(item),
					)
					.map((item) => `${item.title} (${item.scope})`);
			});

	return {
		id: data.id,
		name: data.full_name || fallback.name,
		email: data.email || authUser.email || '',
		role: isValidRole(data.role) ? data.role : 'member',
		chapter: data.chapter_label || fallback.chapter,
		membershipStatus: isValidMembershipStatus(data.membership_status)
			? data.membership_status
			: 'pending',
		avatar: data.avatar_url || '',
		birthday: data.birthday || null,
		bio: data.bio || null,
		positionTitles: [...new Set(positionTitles)],
	};
}

async function checkBirthday(
	client: SupabaseClient,
	profile: Member,
	setNotice: (message: string) => void,
) {
	if (!profile.birthday) return;

	const birthday = new Date(`${profile.birthday}T00:00:00`);
	const today = new Date();

	if (
		birthday.getMonth() !== today.getMonth() ||
		birthday.getDate() !== today.getDate()
	) {
		return;
	}

	setNotice(
		`Happy birthday, ${profile.name}! Your APYM community celebrates you today.`,
	);
	window.setTimeout(() => setNotice(''), 4500);

	const notificationKey = `apym-birthday-notifications:${profile.id}:${new Date().toISOString().slice(0, 10)}`;
	if (localStorage.getItem(notificationKey)) return;

	const { error } = await client.rpc('create_birthday_notifications');

	if (error) {
		console.warn(
			'Birthday notification generation was unavailable:',
			error,
		);
		return;
	}

	localStorage.setItem(notificationKey, 'generated');
	window.dispatchEvent(new Event('apym-notifications-updated'));
}

export function StoreProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<Member | null>(null);
	const [authLoading, setAuthLoading] = useState(true);

	const [posts, setPostsState] = useState<Post[]>(() => {
		try {
			const savedPosts = localStorage.getItem('apym-posts');
			return savedPosts ? JSON.parse(savedPosts) : initialPosts;
		} catch {
			return initialPosts;
		}
	});

	const [theme, setThemeState] = useState(
		() => localStorage.getItem('apym-theme') || 'green',
	);
	const [colorMode, setColorModeState] = useState<'light' | 'dark'>(
		() => (localStorage.getItem('apym-color-mode') === 'dark' ? 'dark' : 'light'),
	);

	const [notice, setNotice] = useState('');

	useEffect(() => {
		applyTheme(theme);
	}, [theme]);

	useEffect(() => {
		document.documentElement.dataset.colorMode = colorMode;
	}, [colorMode]);

	/**
	 * Restore the saved session once when the application starts.
	 * Token refresh events do not restart profile verification.
	 */
	useEffect(() => {
		if (!supabaseReady || !supabase) {
			setUser(null);
			setAuthLoading(false);
			return;
		}

		let mounted = true;
		const client = supabase;

		const restoreSession = async () => {
			try {
				const { data, error } = await client.auth.getSession();

				if (error) throw error;

				if (!mounted) return;

				if (data.session?.user) {
					const profile = await loadMemberProfile(data.session.user);

					if (!mounted) return;

					setUser(profile);

					await checkBirthday(client, profile, setNotice);
				} else {
					setUser(null);
				}
			} catch (error) {
				console.error('APYM session restoration failed:', error);

				if (mounted) {
					setUser(null);
				}
			} finally {
				if (mounted) {
					setAuthLoading(false);
				}
			}
		};

		void restoreSession();

		const {
			data: { subscription },
		} = client.auth.onAuthStateChange((event, session) => {
			if (!mounted) return;

			if (event === 'SIGNED_OUT' || !session) {
				setUser(null);
				setAuthLoading(false);
			}

			// Do not restart loading on TOKEN_REFRESHED.
			// Initial session restoration is handled above.
			// Login is handled by the login function.
		});

		return () => {
			mounted = false;
			subscription.unsubscribe();
		};
	}, []);

	/**
	 * Register a new APYM account.
	 * The database trigger creates its pending profile.
	 */
	const register = async (
		name: string,
		email: string,
		password: string,
		chapter: string,
	): Promise<{ needsEmailConfirmation: boolean }> => {
		if (!supabaseReady || !supabase) {
			throw new Error(
				'Supabase is not configured. Check your environment variables.',
			);
		}

		const cleanName = name.trim();
		const cleanEmail = email.trim().toLowerCase();
		const cleanChapter = chapter.trim();

		if (!cleanName || !cleanEmail || !password || !cleanChapter) {
			throw new Error('Please complete all required registration fields.');
		}

		const { data, error } = await supabase.auth.signUp({
			email: cleanEmail,
			password,
			options: {
				data: {
					full_name: cleanName,
					chapter: cleanChapter,
				},
				emailRedirectTo: `${window.location.origin}/login`,
			},
		});

		if (error) throw error;

		return {
			needsEmailConfirmation: !data.session,
		};
	};

	const updateProfile = async (values: {
		name: string;
		birthday: string;
		bio: string;
	}): Promise<void> => {
		if (!supabaseReady || !supabase || !user) {
			throw new Error('Your account is not ready to be updated.');
		}

		const cleanName = values.name.trim();
		const cleanBio = values.bio.trim();

		if (!cleanName) {
			throw new Error('Please enter your full name.');
		}

		const { error } = await supabase
			.from('profiles')
			.update({
				full_name: cleanName,
				birthday: values.birthday || null,
				bio: cleanBio || null,
			})
			.eq('id', user.id);

		if (error) throw error;

		const { error: authError } = await supabase.auth.updateUser({
			data: { full_name: cleanName },
		});

		if (authError) throw authError;

		setUser({
			...user,
			name: cleanName,
			birthday: values.birthday || null,
			bio: cleanBio || null,
		});
	};

	const updateAccount = async (values: {
		email: string;
		password: string;
	}): Promise<{ needsEmailConfirmation: boolean }> => {
		if (!supabaseReady || !supabase || !user) {
			throw new Error('Your account is not ready to be updated.');
		}

		const cleanEmail = values.email.trim().toLowerCase();
		const attrs: { email?: string; password?: string } = {};

		if (cleanEmail && cleanEmail !== user.email) {
			attrs.email = cleanEmail;
		}

		if (values.password) {
			if (values.password.length < 6) {
				throw new Error('Your new password must be at least 6 characters.');
			}

			attrs.password = values.password;
		}

		if (!attrs.email && !attrs.password) {
			throw new Error('Enter a new email address or password to update.');
		}

		const { error } = await supabase.auth.updateUser(attrs);

		if (error) throw error;

		return {
			needsEmailConfirmation: Boolean(attrs.email),
		};
	};

	const uploadAvatar = async (file: File): Promise<void> => {
		if (!supabaseReady || !supabase || !user) {
			throw new Error('Your account is not ready for avatar uploads.');
		}

		if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
			throw new Error('Please choose a JPEG, PNG or WebP image.');
		}

		if (file.size > 5 * 1024 * 1024) {
			throw new Error('Your profile image must be smaller than 5 MB.');
		}

		const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
		const path = `${user.id}/${Date.now()}-${safeName}`;

		const { error: uploadError } = await supabase.storage
			.from('apym-avatars')
			.upload(path, file, {
				cacheControl: '3600',
				upsert: false,
				contentType: file.type,
			});

		if (uploadError) throw uploadError;

		const { error: profileError } = await supabase
			.from('profiles')
			.update({ avatar_url: path })
			.eq('id', user.id);

		if (profileError) throw profileError;

		setUser({ ...user, avatar: path });
	};

	/**
	 * Sign in and retrieve the verified database profile.
	 */
	const login = async (email: string, password: string): Promise<void> => {
		if (!supabaseReady || !supabase) {
			throw new Error(
				'Supabase is not configured. Check your environment variables.',
			);
		}

		setAuthLoading(true);

		try {
			const { data, error } = await supabase.auth.signInWithPassword({
				email: email.trim().toLowerCase(),
				password,
			});

			if (error) throw error;

			if (!data.user) {
				throw new Error('Unable to retrieve your authenticated account.');
			}

			const profile = await loadMemberProfile(data.user);

			setUser(profile);
			await checkBirthday(supabase, profile, setNotice);
		} catch (error) {
			setUser(null);
			throw error;
		} finally {
			setAuthLoading(false);
		}
	};

	/**
	 * Sign out.
	 */
	const logout = async (): Promise<void> => {
		if (supabase) {
			const { error } = await supabase.auth.signOut();

			if (error) throw error;
		}

		setUser(null);
		setAuthLoading(false);
	};

	/**
	 * Persist posts locally until the Supabase
	 * community-post system is implemented.
	 */
	const setPosts = (newPosts: Post[]) => {
		setPostsState(newPosts);

		try {
			localStorage.setItem('apym-posts', JSON.stringify(newPosts));
		} catch (error) {
			console.error('Unable to save posts:', error);
		}
	};

	const setTheme = (value: string) => {
		setThemeState(value);
		applyTheme(value);

		try {
			localStorage.setItem('apym-theme', value);
		} catch (error) {
			console.error('Unable to save theme:', error);
		}
	};

	const setColorMode = (value: 'light' | 'dark') => {
		setColorModeState(value);
		document.documentElement.dataset.colorMode = value;

		try {
			localStorage.setItem('apym-color-mode', value);
		} catch (error) {
			console.error('Unable to save color mode:', error);
		}
	};

	const notify = (message: string) => {
		setNotice(message);

		window.setTimeout(() => {
			setNotice('');
		}, 3200);
	};

	return (
		<Ctx.Provider
			value={{
				user,
				authLoading,
				posts,
				setPosts,
				login,
				register,
				updateProfile,
				updateAccount,
				uploadAvatar,
				logout,
				theme,
				setTheme,
				colorMode,
				setColorMode,
				notify,
				notice,
			}}
		>
			{children}
		</Ctx.Provider>
	);
}

export function useStore() {
	const context = useContext(Ctx);

	if (!context) {
		throw new Error('useStore must be used inside StoreProvider.');
	}

	return context;
}
