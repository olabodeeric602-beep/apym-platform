import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { useStore } from '../lib/store';

export default function Protected({ children }: { children: ReactNode }) {
	const { user, authLoading } = useStore();

	if (authLoading) {
		return (
			<div className='page-loader'>
				<div className='loader-spinner' />
				<p>Verifying your APYM membership...</p>
			</div>
		);
	}

	if (!user) {
		return (
			<Navigate
				to='/login'
				replace
			/>
		);
	}

	if (user.membershipStatus === 'pending') {
		return (
			<div className='membership-status-page'>
				<div className='membership-status-card'>
					<span className='membership-status-icon'>⏳</span>
					<p className='section-kicker'>APYM MEMBERSHIP</p>
					<h1>Application under review</h1>
					<p>
						Your account has been created successfully, but your membership is
						awaiting approval from an authorised APYM administrator.
					</p>
					<p>
						You will be able to access the member platform once your application
						has been approved.
					</p>
					<button
						type='button'
						onClick={() => {
							void useStore;
						}}
						style={{ display: 'none' }}
					/>
				</div>
			</div>
		);
	}

	if (user.membershipStatus === 'rejected') {
		return (
			<div className='membership-status-page'>
				<div className='membership-status-card'>
					<p className='section-kicker'>APYM MEMBERSHIP</p>
					<h1>Application not approved</h1>
					<p>
						Your membership application was not approved. Please contact the
						APYM Secretariat for clarification.
					</p>
				</div>
			</div>
		);
	}

	if (user.membershipStatus === 'suspended') {
		return (
			<div className='membership-status-page'>
				<div className='membership-status-card'>
					<p className='section-kicker'>APYM MEMBERSHIP</p>
					<h1>Account suspended</h1>
					<p>
						Access to the APYM member platform has been suspended. Please
						contact the appropriate APYM administrator.
					</p>
				</div>
			</div>
		);
	}

	return <>{children}</>;
}
