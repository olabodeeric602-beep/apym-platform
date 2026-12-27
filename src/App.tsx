import { lazy, Suspense, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import { StoreProvider, useStore } from './lib/store';
import AppShell from './components/AppShell';
import Protected from './components/Protected';

// Lazy-load pages
const Home = lazy(() => import('./pages/Home'));

const Login = lazy(() =>
	import('./pages/Auth').then((module) => ({
		default: module.Login,
	})),
);

const Register = lazy(() =>
	import('./pages/Auth').then((module) => ({
		default: module.Register,
	})),
);

const Dashboard = lazy(() => import('./pages/Dashboard'));

// Community pages
const Feed = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Feed,
	})),
);

const Groups = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Groups,
	})),
);

const Meetings = lazy(() => import('./pages/meetings'));

const Proposals = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Proposals,
	})),
);

const Events = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Events,
	})),
);

const Members = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Members,
	})),
);

const Notifications = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Notifications,
	})),
);

const Settings = lazy(() =>
	import('./pages/Community').then((module) => ({
		default: module.Settings,
	})),
);

const Profile = lazy(() => import('./pages/Profile'));

const Developer = lazy(() => import('./pages/Developer'));

// Loading screen
function PageLoader() {
	return (
		<div className='apym-page-loader'>
			<div className='apym-loader-spinner' />
			<p>Loading PYFG...</p>
		</div>
	);
}

// Notification toast
function Toast() {
	const { notice } = useStore();
	const location = useLocation();

	if (!location.pathname.startsWith('/app')) return null;

	return notice ? <div className='toast-message'>{notice}</div> : null;
}

function OfflineNotice() {
	const [offline, setOffline] = useState(() => !navigator.onLine);

	useEffect(() => {
		const handleOffline = () => setOffline(true);
		const handleOnline = () => setOffline(false);

		window.addEventListener('offline', handleOffline);
		window.addEventListener('online', handleOnline);

		return () => {
			window.removeEventListener('offline', handleOffline);
			window.removeEventListener('online', handleOnline);
		};
	}, []);

	if (!offline) return null;

	return (
		<div
			className='offline-notice-backdrop'
			role='alert'
			aria-live='assertive'
		>
			<div className='offline-notice' role='dialog' aria-modal='true'>
				<span className='offline-notice-icon' aria-hidden='true'>
					!
				</span>
				<div>
					<h2>You are offline</h2>
					<p>
						Check your internet connection. This message will close automatically
						when you reconnect.
					</p>
				</div>
			</div>
		</div>
	);
}

// Application routes
function AppRoutes() {
	return (
		<>
			<Suspense fallback={<PageLoader />}>
				<Routes>
					<Route
						path='/'
						element={<Home />}
					/>

					<Route
						path='/login'
						element={<Login />}
					/>

					<Route
						path='/register'
						element={<Register />}
					/>

					<Route
						path='/app'
						element={
							<Protected>
								<AppShell />
							</Protected>
						}
					>
						<Route
							index
							element={<Dashboard />}
						/>

						<Route
							path='feed'
							element={<Feed />}
						/>

						<Route
							path='groups'
							element={<Groups />}
						/>

						<Route
							path='meetings'
							element={<Meetings />}
						/>

						<Route
							path='proposals'
							element={<Proposals />}
						/>

						<Route
							path='events'
							element={<Events />}
						/>

						<Route
							path='members'
							element={<Members />}
						/>

						<Route
							path='notifications'
							element={<Notifications />}
						/>

						<Route
							path='settings'
							element={<Settings />}
						/>

						<Route
							path='profile'
							element={<Profile />}
						/>

						<Route
							path='profile/:id'
							element={<Profile />}
						/>

						<Route
							path='developer'
							element={<Developer />}
						/>
					</Route>

					<Route
						path='*'
						element={<Home />}
					/>
				</Routes>
			</Suspense>

			<Toast />
		</>
	);
}

// Main application
export default function App() {
	return (
		<StoreProvider>
			<AppRoutes />
			<OfflineNotice />
		</StoreProvider>
	);
}
