import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
	ArrowUpRight,
	CalendarDays,
	Heart,
	Lightbulb,
	MessageCircle,
	MessageSquare,
	Plus,
	Users,
} from 'lucide-react';

import { initialPosts } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';

type DashboardPost = {
	id: string;
	author: string;
	role: string;
	content: string;
	createdAt: string;
	likes: number;
	comments: number;
};

function Stat({
	icon,
	label,
	value,
	note,
}: {
	icon: React.ReactNode;
	label: string;
	value: string;
	note: string;
}) {
	return (
		<div className='stat-card'>
			<div className='stat-icon'>{icon}</div>
			<span>{label}</span>
			<strong>{value}</strong>
			<small>{note}</small>
		</div>
	);
}

function PostPreview({ post }: { post: DashboardPost }) {
	return (
		<article className='post-preview'>
			<div className='post-avatar'>{post.author.trim()[0] || 'P'}</div>
			<div>
				<b>{post.author}</b>
				<small>
					{post.role} ·{' '}
					{new Date(post.createdAt).toLocaleDateString([], {
						dateStyle: 'medium',
					})}
				</small>
				<p>{post.content}</p>
				<div className='post-engagement'>
					<span>
						<Heart size={14} /> {post.likes} likes
					</span>
					<span>
						<MessageCircle size={14} /> {post.comments} comments
					</span>
				</div>
			</div>
		</article>
	);
}

export default function Dashboard() {
	const { user, posts: localPosts } = useStore();
	const [communityPosts, setCommunityPosts] = useState<DashboardPost[]>([]);
	const [loadingPosts, setLoadingPosts] = useState(true);

	useEffect(() => {
		if (!supabase || !user) {
			setLoadingPosts(false);
			return;
		}

		const client = supabase;
		let active = true;

		async function loadCommunityPosts() {
			try {
				const { data: rows, error: postError } = await client
					.from('posts')
					.select(
						'id, author_id, content, created_at',
					)
					.order('is_pinned', { ascending: false })
					.order('created_at', { ascending: false })
					.limit(3);

				if (postError) throw postError;

				const postRows = rows || [];
				if (!postRows.length) {
					if (active) setCommunityPosts([]);
					return;
				}

				const postIds = postRows.map((post) => post.id);
				const authorIds = [
					...new Set(postRows.map((post) => post.author_id)),
				];

				const [profileResult, likeResult, commentResult] =
					await Promise.all([
						client
							.from('profiles')
							.select('id, full_name, role')
							.in('id', authorIds),
						client
							.from('post_likes')
							.select('post_id')
							.in('post_id', postIds),
						client
							.from('comments')
							.select('post_id')
							.in('post_id', postIds),
					]);

				if (profileResult.error) throw profileResult.error;
				if (likeResult.error) throw likeResult.error;
				if (commentResult.error) throw commentResult.error;

				const profileMap = new Map(
					(profileResult.data || []).map((profile) => [
						profile.id,
						profile,
					]),
				);
				const likeRows = likeResult.data || [];
				const commentRows = commentResult.data || [];

				if (active) {
					setCommunityPosts(
						postRows.map((post) => {
							const profile = profileMap.get(post.author_id);
							return {
								id: post.id,
								author: profile?.full_name || 'PYFG member',
								role: profile?.role?.replace('_', ' ') || 'Member',
								content: post.content,
								createdAt: post.created_at,
								likes: likeRows.filter(
									(like) => like.post_id === post.id,
								).length,
								comments: commentRows.filter(
									(comment) => comment.post_id === post.id,
								).length,
							};
						}),
					);
				}
			} catch (error) {
				console.error('Unable to load overview posts:', error);
				if (active) setCommunityPosts([]);
			} finally {
				if (active) setLoadingPosts(false);
			}
		}

		void loadCommunityPosts();

		const refreshOnFocus = () => {
			if (document.visibilityState === 'visible') {
				void loadCommunityPosts();
			}
		};

		const channel = client
			.channel(`overview-posts-${user.id}`)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'posts' },
				() => void loadCommunityPosts(),
			)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'post_likes' },
				() => void loadCommunityPosts(),
			)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'comments' },
				() => void loadCommunityPosts(),
			)
			.subscribe();

		window.addEventListener('focus', refreshOnFocus);
		document.addEventListener('visibilitychange', refreshOnFocus);

		return () => {
			active = false;
			window.removeEventListener('focus', refreshOnFocus);
			document.removeEventListener('visibilitychange', refreshOnFocus);
			void client.removeChannel(channel);
		};
	}, [user?.id]);

	const displayPosts =
		communityPosts.length > 0
			? communityPosts
			: !loadingPosts
				? initialPosts
				: [];

	return (
		<>
			<div className='welcome-row'>
				<div>
					<div className='section-kicker'>YOUR COMMUNITY AT A GLANCE</div>
					<h1>
						Good day, {user?.name?.split(' ')[0] || 'Member'} <span>✦</span>
					</h1>
					<p>Here’s what’s happening across your PYFG community.</p>
				</div>
				<Link to='/app/feed' className='btn-primary'>
					<Plus size={17} /> Create a post
				</Link>
			</div>

			<div className='stat-grid'>
				<Stat
					icon={<Users />}
					label='Community chapters'
					value='08'
					note='Across regions'
				/>
				<Stat
					icon={<MessageSquare />}
					label='Community updates'
					value={String(
						communityPosts.length > 0
							? communityPosts.length
							: localPosts.length,
					).padStart(2, '0')}
					note='Latest posts'
				/>
				<Stat
					icon={<CalendarDays />}
					label='Upcoming meetings'
					value='—'
					note='No live schedule yet'
				/>
				<Stat
					icon={<Lightbulb />}
					label='Ideas & proposals'
					value='00'
					note='Start a discussion'
				/>
			</div>

			<div className='dashboard-columns'>
				<section className='panel'>
					<div className='panel-head'>
						<div>
							<span className='section-kicker'>LATEST FROM THE NETWORK</span>
							<h2>Community feed</h2>
						</div>
						<Link to='/app/feed'>
							View all <ArrowUpRight size={15} />
						</Link>
					</div>

					{loadingPosts ? (
						<div className='empty-state'>
							<p>Loading community posts...</p>
						</div>
					) : (
						displayPosts
							.slice(0, 3)
							.map((post) => <PostPreview key={post.id} post={post} />)
					)}
				</section>

				<section className='panel quick-panel'>
					<span className='section-kicker'>GET INVOLVED</span>
					<h2>Make your next move.</h2>
					<p>
						Stay connected, contribute an idea or find your chapter community.
					</p>
					<Link to='/app/groups'>
						<Users /> Explore groups <ArrowUpRight size={15} />
					</Link>
					<Link to='/app/proposals'>
						<Lightbulb /> Share an idea <ArrowUpRight size={15} />
					</Link>
					<Link to='/app/meetings'>
						<CalendarDays /> Meeting space <ArrowUpRight size={15} />
					</Link>
				</section>
			</div>
		</>
	);
}
