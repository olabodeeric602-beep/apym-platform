import { useEffect, useState } from 'react';

import { supabase } from '../lib/supabase';

type AvatarProps = {
	imagePath?: string | null;
	name: string;
	className: string;
	onClick?: () => void;
};

export default function Avatar({ imagePath, name, className, onClick }: AvatarProps) {
	const [imageUrl, setImageUrl] = useState('');

	useEffect(() => {
		let active = true;

		async function resolveImage() {
			setImageUrl('');

			if (!supabase || !imagePath) return;

			const { data, error } = await supabase.storage
				.from('apym-avatars')
				.createSignedUrl(imagePath, 3600);

			if (!active) return;

			if (error) {
				console.warn('Unable to resolve the profile image:', error);
				return;
			}

			setImageUrl(data.signedUrl);
		}

		void resolveImage();

		return () => {
			active = false;
		};
	}, [imagePath]);

	return (
		<span
			className={`${className}${onClick ? ' avatar-clickable' : ''}`}
			role={onClick ? 'button' : 'img'}
			tabIndex={onClick ? 0 : undefined}
			aria-label={`${name}'s profile picture`}
			onClick={onClick}
			onKeyDown={
				onClick
					? (event) => {
							if (event.key === 'Enter' || event.key === ' ') {
								event.preventDefault();
								onClick();
							}
						}
					: undefined
			}
		>
			{imageUrl ? <img src={imageUrl} alt='' /> : name.trim()[0] || 'M'}
		</span>
	);
}
