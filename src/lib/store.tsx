import {
	createContext,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from 'react';

import type { User as SupabaseUser } from '@supabase/supabase-js';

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

	logout: () => Promise<void>;

	theme: string;
	setTheme: (value: string) => void;

	notify: (message: string) => void;
	notice: string;
};

const Ctx = createContext<Store | null>(null);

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
			'id, full_name, email, role, chapter_label, avatar_url, membership_status',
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
	};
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

	const [notice, setNotice] = useState('');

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

		try {
			localStorage.setItem('apym-theme', value);
		} catch (error) {
			console.error('Unable to save theme:', error);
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
				logout,
				theme,
				setTheme,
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
