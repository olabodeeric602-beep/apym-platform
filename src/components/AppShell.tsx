import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
	Bell,
	ChevronDown,
	LogOut,
	Menu,
	Search,
	Settings,
	X,
} from 'lucide-react';

import Avatar from './Avatar';
import { navItems } from '../lib/data';
import { useStore } from '../lib/store';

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

export default function AppShell() {
	const { user, logout } = useStore();
	const [open, setOpen] = useState(false);
	const nav = useNavigate();

	useEffect(() => {
		if (!open) return;

		function closeOnEscape(event: KeyboardEvent) {
			if (event.key === 'Escape') setOpen(false);
		}

		window.addEventListener('keydown', closeOnEscape);
		return () => window.removeEventListener('keydown', closeOnEscape);
	}, [open]);

	return (
		<div className='app-shell'>
			<aside
				className={open ? 'sidebar open' : 'sidebar'}
				id='app-navigation'
			>
				<div className='app-brand'>
					<img
						src='/images/apym-logo.png'
						alt='APYM'
					/>
					<div>
						APYM<small>COMMUNITY</small>
					</div>
					<button
						className='close-side'
						onClick={() => setOpen(false)}
						aria-label='Close navigation'
					>
						<X />
					</button>
				</div>

				<div className='side-label'>WORKSPACE</div>

				{navItems.map(([label, path]) => (
					<NavLink
						end={path === '/app'}
						onClick={() => setOpen(false)}
						className={({ isActive }) =>
							isActive ? 'side-link active' : 'side-link'
						}
						to={path}
						key={path}
					>
						<span className='side-icon'>{iconFor(label)}</span>
						{label}
						{label === 'Notifications' && (
							<i className='side-count'>2</i>
						)}
					</NavLink>
				))}

				<div className='sidebar-bottom'>
					<div className='side-label'>YOUR ACCOUNT</div>
					<button
						className='side-link'
						onClick={() => nav('/app/settings')}
					>
						<Settings size={17} /> Settings
					</button>
					<button
						className='side-link'
						onClick={() => {
							void logout();
							nav('/');
						}}
					>
						<LogOut size={17} /> Sign out
					</button>

					<button
						className='user-mini'
						onClick={() => nav('/app/profile')}
					>
						<Avatar
							className='user-avatar'
							imagePath={user?.avatar}
							name={user?.name || 'APYM member'}
						/>
						<span>
							<b>{user?.name}</b>
							<small>
								{user?.role.replace('_', ' ')} · {user?.chapter}
							</small>
						</span>
						<ChevronDown size={15} />
					</button>
				</div>
			</aside>

			<div className='app-main'>
				<header className='app-topbar'>
					<button
						className='mobile-toggle'
						onClick={() => setOpen(!open)}
						aria-label={open ? 'Close navigation' : 'Open navigation'}
						aria-expanded={open}
						aria-controls='app-navigation'
					>
						{open ? <X /> : <Menu />}
					</button>

					<div className='top-search'>
						<Search size={16} />
						<input
							name='community-search'
							placeholder='Search your APYM community'
							aria-label='Search APYM community'
						/>
					</div>

					<div className='top-actions'>
						<button
							onClick={() => nav('/app/notifications')}
							aria-label='Notifications'
						>
							<Bell size={19} />
							<i />
						</button>
						<button
							onClick={() => nav('/app/profile')}
							aria-label='Open profile'
						>
							<Avatar
								className='user-avatar'
								imagePath={user?.avatar}
								name={user?.name || 'APYM member'}
							/>
						</button>
					</div>
				</header>

				<div className='app-content'>
					<Outlet />
				</div>
			</div>

			{open && (
				<button
					className='sidebar-backdrop'
					onClick={() => setOpen(false)}
					aria-label='Close navigation'
				/>
			)}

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
					className={open ? 'app-mobile-link active' : 'app-mobile-link'}
					onClick={() => setOpen(!open)}
					aria-expanded={open}
					aria-controls='app-navigation'
				>
					<Menu size={17} />
					More
				</button>
			</nav>
		</div>
	);
}
