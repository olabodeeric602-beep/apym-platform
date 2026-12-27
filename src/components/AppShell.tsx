import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
	Bell,
	ChevronDown,
	LogOut,
	Menu,
	Search,
	Settings,
	ShieldCheck,
	X,
	Home,
	Newspaper,
	Users,
	CalendarDays,
	Lightbulb,
	UserRound,
	Info,
} from 'lucide-react';

import Avatar from './Avatar';
import { isPlatformAdmin, navItems } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';

type SearchResult = {
	key: string;
	type: string;
	title: string;
	description: string;
	path: string;
};

function iconFor(label: string) {
	const icons: Record<string, string> = {
		Overview: '⌂',
		'Community feed': '◫',
		Groups: '♧',
		Meetings: '◷',
		'Proposals & ideas': '✳',
		Events: '▦',
		Members: '♙',
		Notifications: '◉',
		Profile: '◎',
		Settings: '⚙',
		'About developer': '‹›',
	};

	return icons[label] || '•';
}

function desktopIconFor(label: string) {
	const icons: Record<string, ReactNode> = {
		Overview: <Home size={18} />,
		'Community feed': <Newspaper size={18} />,
		Groups: <Users size={18} />,
		Meetings: <CalendarDays size={18} />,
		'Proposals & ideas': <Lightbulb size={18} />,
		Events: <CalendarDays size={18} />,
		Members: <Users size={18} />,
		Notifications: <Bell size={18} />,
		Profile: <UserRound size={18} />,
		Settings: <Settings size={18} />,
		'About developer': <Info size={18} />,
	};

	return icons[label] || <Home size={18} />;
}

export default function AppShell() {
	const { user, logout } = useStore();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');
	const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
	const [searchLoading, setSearchLoading] = useState(false);
	const [searchError, setSearchError] = useState('');
	const [unreadCount, setUnreadCount] = useState(0);
	const searchInput = useRef<HTMLInputElement>(null);
	const nav = useNavigate();

	useEffect(() => {
		const query = searchTerm.trim();
		const normalizedQuery = query.toLowerCase();
		const sectionResults: SearchResult[] = navItems
			.filter(([label]) => label.toLowerCase().includes(normalizedQuery))
			.map(([label, path]) => ({
				key: path,
				type: 'Section',
				title: label,
				description: 'Open this area of your PYFG community',
				path,
			}));

		if (!query) {
			setSearchResults([]);
			setSearchError('');
			setSearchLoading(false);
			return;
		}

		setSearchResults(sectionResults);
		setSearchError('');
		setSearchLoading(false);

		if (query.length < 2) {
			setSearchLoading(false);
			return;
		}

		const client = supabase;
		if (!client) {
			setSearchError('Community search is unavailable right now.');
			return;
		}

		let active = true;
		const timer = window.setTimeout(() => {
			setSearchLoading(true);
			const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;

			void Promise.all([
				client
					.from('profiles')
					.select('id, full_name, role, chapter_label')
					.ilike('full_name', pattern)
					.limit(4),
				client
					.from('posts')
					.select('id, content')
					.ilike('content', pattern)
					.limit(4),
				client
					.from('groups')
					.select('id, name, description')
					.ilike('name', pattern)
					.limit(4),
			])
				.then(([profiles, posts, groups]) => {
					if (profiles.error) throw profiles.error;
					if (posts.error) throw posts.error;
					if (groups.error) throw groups.error;

					const results: SearchResult[] = [
						...sectionResults,
						...(profiles.data || []).map((profile) => ({
							key: `member-${profile.id}`,
							type: 'Member',
							title: profile.full_name,
							description: `${profile.role.replace('_', ' ')} · ${profile.chapter_label || 'PYFG'}`,
							path: '/app/members',
						})),
						...(posts.data || []).map((post) => ({
							key: `post-${post.id}`,
							type: 'Post',
							title: post.content,
							description: 'Open the community feed',
							path: '/app/feed',
						})),
						...(groups.data || []).map((group) => ({
							key: `group-${group.id}`,
							type: 'Group',
							title: group.name,
							description: group.description || 'Open community groups',
							path: '/app/groups',
						})),
					];

					if (active) setSearchResults(results);
				})
				.catch((error: unknown) => {
					console.error('Community search failed:', error);
					if (active) {
						setSearchError('Search could not be completed. Please try again.');
					}
				})
				.finally(() => {
					if (active) setSearchLoading(false);
				});
		}, 250);

		return () => {
			active = false;
			window.clearTimeout(timer);
		};
	}, [searchTerm]);

	useEffect(() => {
		if (!supabase || !user) {
			setUnreadCount(0);
			return;
		}

		const client = supabase;
		let active = true;
		const refreshUnreadCount = async () => {
			const { count, error } = await client
				.from('notifications')
				.select('id', { count: 'exact', head: true })
				.eq('member_id', user.id)
				.is('read_at', null);

			if (error) {
				console.error('Unable to load unread notification count:', error);
				return;
			}

			if (active) setUnreadCount(count || 0);
		};

		window.addEventListener(
			'apym-notifications-updated',
			refreshUnreadCount,
		);
		void refreshUnreadCount();

		return () => {
			active = false;
			window.removeEventListener(
				'apym-notifications-updated',
				refreshUnreadCount,
			);
		};
	}, [user?.id]);

	return (
		<div className='app-shell'>
			<div className='app-main'>
				<header className='app-topbar'>
					<div
						className={
							mobileSearchOpen
								? 'app-search-wrap mobile-search-open'
								: 'app-search-wrap'
						}
						id='community-search'
					>
						<div className='top-search'>
							<button
								className='search-trigger'
								type='button'
								aria-label='Focus community search'
								onClick={() => searchInput.current?.focus()}
							>
								<Search size={16} />
							</button>
							<input
								ref={searchInput}
								name='community-search'
								placeholder='Search your PYFG community'
								aria-label='Search PYFG community'
								id='community-search-input'
								type='search'
								value={searchTerm}
								onChange={(event) => setSearchTerm(event.target.value)}
								onKeyDown={(event) => {
									if (event.key === 'Escape') {
										setSearchTerm('');
										setMobileSearchOpen(false);
									}
								}}
							/>
						</div>
						{searchTerm.trim() && (
							<div
								className='app-search-results'
								role='region'
								aria-label='Search results'
								aria-live='polite'
							>
								{searchLoading && (
									<p className='app-search-message'>Searching community...</p>
								)}
								{searchError && (
									<p
										className='app-search-message error'
										role='alert'
									>
										{searchError}
									</p>
								)}
								{searchResults.map((result) => (
									<Link
										className='app-search-result'
										to={result.path}
										key={result.key}
										onClick={() => {
											setSearchTerm('');
											setMobileSearchOpen(false);
										}}
									>
										<span>{result.type}</span>
										<b>{result.title}</b>
										<small>{result.description}</small>
									</Link>
								))}
								{!searchLoading &&
									!searchError &&
									searchResults.length === 0 && (
										<p className='app-search-message'>
											No matches found. Try a section, member, post, or group.
										</p>
									)}
								{searchTerm.trim().length === 1 && (
									<p className='app-search-message'>
										Type one more character to search community content.
									</p>
								)}
							</div>
						)}
					</div>

					<div className='top-actions'>
						<button
							className='mobile-search-toggle'
							onClick={() => {
								const nextOpen = !mobileSearchOpen;
								setMobileSearchOpen(nextOpen);
								if (nextOpen) {
									window.requestAnimationFrame(() =>
										searchInput.current?.focus(),
									);
								}
							}}
							aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
							aria-expanded={mobileSearchOpen}
							aria-controls='community-search-input'
						>
							{mobileSearchOpen ? <X size={19} /> : <Search size={19} />}
						</button>
						{isPlatformAdmin(user?.role, user?.positionTitles) && (
							<button
								className='admin-header-button'
								onClick={() => nav('/app/members')}
								aria-label='Open member management'
							>
								<ShieldCheck size={17} />
								<span>Manage members</span>
							</button>
						)}
						<button
							onClick={() => nav('/app/notifications')}
							aria-label={
								unreadCount > 0
									? `Notifications, ${unreadCount} unread`
									: 'Notifications'
							}
						>
							<Bell size={19} />
							{unreadCount > 0 && <i />}
						</button>
						<button
							onClick={() => nav('/app/profile')}
							aria-label='Open profile'
						>
							<Avatar
								className='user-avatar'
								imagePath={user?.avatar}
								name={user?.name || 'PYFG member'}
							/>
						</button>
					</div>
				</header>

				<div className='app-content'>
					<Outlet />
				</div>
			</div>

			<aside
				className={
					mobileMenuOpen ? 'mobile-app-sidebar open' : 'mobile-app-sidebar'
				}
				id='mobile-app-navigation'
				aria-hidden={!mobileMenuOpen}
			>
				<div className='mobile-sidebar-heading'>
					<div>
						PYFG <small>COMMUNITY</small>
					</div>
					<button
						type='button'
						onClick={() => setMobileMenuOpen(false)}
						aria-label='Close navigation'
					>
						<X size={20} />
					</button>
				</div>

				<nav aria-label='Mobile sidebar navigation'>
					{navItems.map(([label, path]) => (
						<NavLink
							end={path === '/app'}
							className={({ isActive }) =>
								isActive ? 'mobile-side-link active' : 'mobile-side-link'
							}
							to={path}
							key={path}
							onClick={() => setMobileMenuOpen(false)}
						>
							<span>{iconFor(label)}</span>
							{label}
							{label === 'Notifications' && unreadCount > 0 && (
								<i>{unreadCount}</i>
							)}
						</NavLink>
					))}
				</nav>

				<div className='mobile-sidebar-account'>
					<button
						type='button'
						onClick={() => {
							setMobileMenuOpen(false);
							nav('/app/profile');
						}}
					>
						<Avatar
							className='user-avatar'
							imagePath={user?.avatar}
							name={user?.name || 'PYFG member'}
						/>
						<span>
							<b>{user?.name}</b>
							<small>{user?.role.replace('_', ' ')}</small>
						</span>
						<ChevronDown size={15} />
					</button>
					<button
						type='button'
						className='mobile-signout'
						onClick={() => {
							setMobileMenuOpen(false);
							void logout();
							nav('/');
						}}
					>
						<LogOut size={17} />
						Sign out
					</button>
				</div>
			</aside>

			{mobileMenuOpen && (
				<button
					type='button'
					className='mobile-sidebar-backdrop'
					onClick={() => setMobileMenuOpen(false)}
					aria-label='Close navigation'
				/>
			)}

			<nav
				className='app-desktop-dock'
				aria-label='Primary navigation'
			>
				{navItems.map(([label, path]) => (
					<NavLink
						end={path === '/app'}
						className={({ isActive }) =>
							isActive ? 'app-desktop-dock-link active' : 'app-desktop-dock-link'
						}
						to={path}
						key={path}
						aria-label={label}
						title={label}
					>
						<span>{desktopIconFor(label)}</span>
						<i>{label}</i>
					</NavLink>
				))}
			</nav>

			<nav
				className='app-mobile-nav'
				aria-label='Main navigation'
			>
				{navItems.slice(0, 4).map(([label, path]) => (
					<NavLink
						end={path === '/app'}
						className={({ isActive }) =>
							isActive ? 'app-mobile-link active' : 'app-mobile-link'
						}
						to={path}
						key={path}
						aria-label={label}
						title={label}
					>
						<span>{iconFor(label)}</span>
						{label === 'Overview'
							? 'Home'
							: label === 'Community feed'
								? 'Feed'
								: label}
					</NavLink>
				))}
				<button
					type='button'
					className={
						mobileMenuOpen ? 'app-mobile-link active' : 'app-mobile-link'
					}
					onClick={() => setMobileMenuOpen(true)}
					aria-label='Open navigation menu'
					aria-expanded={mobileMenuOpen}
					aria-controls='mobile-app-navigation'
				>
					<Menu size={17} />
					More
				</button>
			</nav>
		</div>
	);
}
