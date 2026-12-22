import { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
	ArrowRight,
	ArrowUpRight,
	Users,
	Landmark,
	Sprout,
	Lightbulb,
	type LucideIcon,
} from 'lucide-react';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

import { lazy, Suspense } from 'react';

const Globe = lazy(() => import('../components/Globe'));

gsap.registerPlugin(ScrollTrigger);

const leaders = [
	{
		name: 'HON. Dr. Eze Chinedu Johnson',
		title: 'Founder & National President',
		img: '/images/founder-seated.webp',
	},
	{
		name: 'HON. Justice Ihuoma Ogbonna',
		title: 'Grand Patron',
		img: '/images/grand-patron.webp',
	},
	{
		name: 'HON. Dr. Martina Amarachi Ononiwu',
		title: 'Patroness',
		img: '/images/patroness.webp',
	},
	{
		name: 'HON. Uzodike Aron',
		title: 'Patron',
		img: '/images/patron-uzodike.webp',
	},
];

const chapterImages = [
	['Abia', '/images/abia-chapter.webp'],
	['Rivers', '/images/rivers-chapter.webp'],
	['Dubai', '/images/dubai-chapter.webp'],
] as const;

const values: {
	Icon: LucideIcon;
	title: string;
	desc: string;
}[] = [
	{
		Icon: Users,
		title: 'Youth inclusion',
		desc: 'Amplifying young people’s voices in decisions that affect their future.',
	},
	{
		Icon: Landmark,
		title: 'Good governance',
		desc: 'Encouraging accountability, transparency and responsible leadership.',
	},
	{
		Icon: Sprout,
		title: 'Community progress',
		desc: 'Supporting initiatives that contribute to stronger communities.',
	},
	{
		Icon: Lightbulb,
		title: 'Leadership & growth',
		desc: 'Creating room for mentorship, skills, ideas and collaboration.',
	},
];

const otherChapters = ['Imo', 'Anambra', 'Lagos', 'Abuja', 'Ghana'];

const rankLevels = [
	{
		name: 'Youth Observer',
		description:
			'Learn, listen and contribute to the movement’s conversations.',
		level: '01',
	},
	{
		name: 'Community Contributor',
		description:
			'Participate in projects, discussions and chapter activities.',
		level: '02',
	},
	{
		name: 'Chapter Delegate',
		description:
			'Represent members and coordinate meaningful local action.',
		level: '03',
	},
	{
		name: 'Executive Delegate',
		description:
			'Lead programmes and help shape the movement’s direction.',
		level: '04',
	},
] as const;

const impactStats = [
	{ label: 'Members joined', value: 0 },
	{ label: 'Active petitions', value: 0 },
	{ label: 'Regions covered', value: 8 },
	{ label: 'Youth bills drafted', value: 0 },
] as const;

export default function Home() {
	const [rankIndex, setRankIndex] = useState(0);

	useLayoutEffect(() => {
		const media = gsap.matchMedia();

		media.add('(prefers-reduced-motion: no-preference)', () => {
			const ctx = gsap.context(() => {
				// Hero entrance animation
				gsap.from('.hero-copy > *', {
					y: 25,
					opacity: 0,
					duration: 0.7,
					stagger: 0.1,
					ease: 'power2.out',
				});

				// Scroll reveal animations
				gsap.utils.toArray<HTMLElement>('.reveal').forEach((element) => {
					gsap.from(element, {
						y: 30,
						opacity: 0,
						duration: 0.65,
						ease: 'power2.out',
						scrollTrigger: {
							trigger: element,
							start: 'top 88%',
							once: true,
						},
					});
				});

				// Orbit animation
				gsap.to('.orbit-ring', {
					rotation: 360,
					duration: 60,
					repeat: -1,
					ease: 'none',
				});

				gsap.utils.toArray<HTMLElement>('.impact-number').forEach((element) => {
					const value = Number(element.dataset.value || 0);

					gsap.fromTo(
						element,
						{ innerText: 0 },
						{
							innerText: value,
							duration: 1.4,
							snap: { innerText: 1 },
							ease: 'power2.out',
							scrollTrigger: {
								trigger: element,
								start: 'top 90%',
								once: true,
							},
						},
					);
				});
			});

			return () => ctx.revert();
		});

		return () => media.revert();
	}, []);

	return (
		<>
			<Navbar />

			<main>
				{/* HERO */}
				<section className='hero'>
					<div className='hero-grid' />

					<div className='hero-copy'>
						<div className='eyebrow'>
							<span />A YOUTH-DRIVEN MOVEMENT · NIGERIA & BEYOND
						</div>

						<h1>
							Empowering Youth,
							<br />
							<em>Reinventing</em> Governance.
						</h1>

						<p>
							Bringing young people together to strengthen youth inclusion,
							develop responsible leadership and contribute to the progress of
							our communities.
						</p>

						<div className='hero-actions'>
							<Link
								className='btn-primary'
								to='/register'
							>
								Become part of PYFG
								<ArrowRight size={17} />
							</Link>

							<a
								className='btn-ghost'
								href='#about'
							>
								Discover our movement
								<ArrowUpRight size={16} />
							</a>
						</div>

						<div className='hero-proof'>
							<div className='avatar-stack'>
								<b>A</b>
								<b>P</b>
								<b>Y</b>
								<b>M</b>
							</div>

							<span>
								<strong>One connected community</strong>
								<small>Rooted in Abia. Connected across borders.</small>
							</span>
						</div>
					</div>

					<div className='hero-visual'>
						<div className='visual-glow' />
						<div className='orbit-ring' />

						<Suspense
							fallback={
								<div
									className='globe globe-loading'
									aria-label='Loading 3D globe'
								/>
							}
						>
							<Globe />
						</Suspense>

						<div className='floating-label label-one'>
							<span className='pulse-dot' />
							Youth connection
						</div>

						<div className='floating-label label-two'>ABIA · NIGERIA</div>

						<div className='visual-caption'>
							A network of ideas, people and possibilities
						</div>
					</div>

					<div className='hero-bottom'>
						<span>01 / A SHARED PURPOSE</span>
						<span>SCROLL TO EXPLORE ↓</span>
					</div>
				</section>

				{/* TICKER */}
				<section className='ticker'>
					<div>
						YOUTH INCLUSION <i>✳</i>
						GOOD GOVERNANCE <i>✳</i>
						COMMUNITY DEVELOPMENT <i>✳</i>
						LEADERSHIP <i>✳</i>
						EMPOWERMENT <i>✳</i>
						YOUTH INCLUSION <i>✳</i>
					</div>
				</section>

				{/* ABOUT */}
				<section
					id='about'
					className='section about-section'
				>
					<div className='section-kicker reveal'>01 — WHO WE ARE</div>

					<div className='about-layout'>
						<div className='reveal'>
							<h2>
								A platform for young people to <span>belong, contribute</span>{' '}
								and lead.
							</h2>
						</div>

						<div className='about-text reveal'>
							<p>
								Progressive Youths for Good Governance Forum in Abia, also known
								as Progressive Youth for Good Governance (PYFG), brings together
								Abia-born and Abia-based youths, alongside supporters of youth
								development from other places.
							</p>

							<p>
								Conceived by HON. Dr. Eze Chinedu Johnson with the support and
								collaboration of other progressive youths, the movement creates
								an organised space for dialogue, leadership development, civic
								participation and community advancement.
							</p>

							<Link
								className='text-link'
								to='/register'
							>
								Connect with the movement
								<ArrowUpRight size={16} />
							</Link>
						</div>
					</div>

					<div className='value-grid'>
						{values.map(({ Icon, title, desc }) => (
							<article
								className='value-card reveal'
								key={title}
							>
								<Icon size={23} />
								<h3>{title}</h3>
								<p>{desc}</p>
							</article>
						))}
					</div>
				</section>

				{/* VISION */}
				<section
					id='mission'
					className='mission-section'
				>
					<div className='mission-orb' />

					<div className='section-kicker reveal'>02 — OUR VISION</div>

					<div className='mission-content reveal'>
						<span>“</span>

						<h2>
							Together, we enhance the <em>voice of the youths.</em>
						</h2>

						<p>
							We believe every young person has something valuable to
							contribute, regardless of background, location or financial
							status.
						</p>
					</div>

					<div className='mission-pillars reveal'>
						<article>
							<span>01</span>
							<h3>Transparency</h3>
							<p>Clear information, accountable decisions and open dialogue.</p>
						</article>
						<article>
							<span>02</span>
							<h3>Youth representation</h3>
							<p>Meaningful participation in decisions that shape the future.</p>
						</article>
						<article>
							<span>03</span>
							<h3>Actionable policies</h3>
							<p>Ideas developed into practical, community-focused action.</p>
						</article>
					</div>

					<div className='mission-foot'>
						<span>UNITY IS OUR STRENGTH</span>
						<span>IDEAS INTO ACTION</span>
						<span>PROGRESS FOR ALL</span>
					</div>
				</section>

				{/* ROLE & RANKING */}
				<section
					id='ranks'
					className='section rank-section'
				>
					<div className='section-heading reveal'>
						<div>
							<div className='section-kicker'>03 — GROW WITH THE MOVEMENT</div>
							<h2>
								A path for
								<br />
								<span>purposeful leadership.</span>
							</h2>
						</div>
						<p>
							Members grow by learning, contributing, representing their
							communities and taking responsibility for collective progress.
						</p>
					</div>

					<div className='rank-preview reveal'>
						<div className='rank-visual'>
							<div
								className='rank-badge'
								style={{
									transform: `rotateY(${rankIndex * 12}deg) rotateX(-8deg)`,
								}}
							>
								<span>{rankLevels[rankIndex].level}</span>
								<strong>{rankLevels[rankIndex].name}</strong>
								<small>PYFG LEADERSHIP PATH</small>
							</div>
						</div>

						<div className='rank-copy'>
							<span className='section-kicker'>
								RANK {rankLevels[rankIndex].level}
							</span>
							<h3>{rankLevels[rankIndex].name}</h3>
							<p>{rankLevels[rankIndex].description}</p>

							<div className='rank-controls'>
								{rankLevels.map((rank, index) => (
									<button
										key={rank.name}
										className={rankIndex === index ? 'active' : ''}
										onClick={() => setRankIndex(index)}
										aria-label={`Preview ${rank.name}`}
									>
										{rank.level}
									</button>
								))}
							</div>
						</div>
					</div>
				</section>

				{/* LEADERSHIP */}
				<section
					id='leadership'
					className='section leadership-section'
				>
					<div className='section-heading reveal'>
						<div>
							<div className='section-kicker'>03 — LEADERSHIP & GUIDANCE</div>

							<h2>
								People behind
								<br />
								<span>the purpose.</span>
							</h2>
						</div>

						<p>
							Recognising the individuals whose initiative, guidance and support
							help shape the movement.
						</p>
					</div>

					<div className='leader-grid'>
						{leaders.map((leader, index) => (
							<article
								className='leader-card reveal'
								key={leader.name}
							>
								<div className='leader-image'>
									<img
										src={leader.img}
										alt={leader.name}
										loading='lazy'
										decoding='async'
										width='600'
										height='750'
									/>

									<span>0{index + 1}</span>
								</div>

								<div className='leader-meta'>
									<h3>{leader.name}</h3>
									<p>{leader.title}</p>
								</div>
							</article>
						))}
					</div>

					<div className='founder-note reveal'>
						<img
							src='/images/cac-certificate.jpeg'
							alt='Certificate of incorporation'
							loading='lazy'
							decoding='async'
							width='800'
							height='600'
						/>

						<div>
							<span className='section-kicker'>FORMAL RECOGNITION</span>

							<h3>A movement with a registered foundation.</h3>

							<p>
								The certificate supplied by the organisation identifies the
								registered body as Progressive Youths for Good Governance Forum
								in Abia. Registration details are shown in the document.
							</p>
						</div>
					</div>
				</section>

				{/* CHAPTERS */}
				<section
					id='chapters'
					className='section chapters-section'
				>
					<div className='section-heading reveal'>
						<div>
							<div className='section-kicker'>04 — OUR NETWORK</div>

							<h2>
								Connected across
								<br />
								<span>communities.</span>
							</h2>
						</div>

						<p>
							PYFG’s network includes chapters and communities in Nigeria and
							beyond.
						</p>
					</div>

					<div className='chapter-grid'>
						{chapterImages.map(([name, img]) => (
							<article
								className='chapter-card reveal'
								key={name}
							>
								<img
									src={img}
									alt={`${name} chapter`}
									loading='lazy'
									decoding='async'
									width='800'
									height='500'
								/>

								<div>
									<span>CHAPTER</span>
									<h3>{name}</h3>
									<ArrowUpRight />
								</div>
							</article>
						))}
					</div>

					<div className='chapter-list reveal'>
						<span>OUR NETWORK ALSO INCLUDES</span>

						{otherChapters.map((chapter) => (
							<b key={chapter}>{chapter}</b>
						))}
					</div>
				</section>

				{/* IMPACT */}
				<section className='impact-section'>
					<div className='section-heading reveal'>
						<div>
							<div className='section-kicker'>LIVE PLATFORM INDICATORS</div>
							<h2>
								Measuring
								<br />
								<span>community momentum.</span>
							</h2>
						</div>
						<p>
							These indicators are connected to the platform’s live data model.
							Current values remain zero until verified community records are
							available.
						</p>
					</div>

					<div className='impact-grid'>
						{impactStats.map((stat) => (
							<article
								className='impact-card reveal'
								key={stat.label}
							>
								<strong
									className='impact-number'
									data-value={stat.value}
								>
									0
								</strong>
								<span>{stat.label}</span>
							</article>
						))}
					</div>
				</section>

				{/* ACTIVITIES */}
				<section className='section activity-section'>
					<div className='section-heading reveal'>
						<div>
							<div className='section-kicker'>05 — THE MOVEMENT IN ACTION</div>

							<h2>
								Showing up.
								<br />
								<span>Working together.</span>
							</h2>
						</div>

						<p>
							Meetings, collaboration and chapter activities bring members
							together around shared objectives.
						</p>
					</div>

					<div className='activity-mosaic'>
						<img
							className='activity-large reveal'
							src='/images/general-meeting-3.webp'
							alt='PYFG general meeting'
							loading='lazy'
							decoding='async'
							width='1200'
							height='800'
						/>

						<img
							className='reveal'
							src='/images/board-meeting.webp'
							alt='Board meeting'
							loading='lazy'
							decoding='async'
							width='800'
							height='600'
						/>

						<img
							className='reveal'
							src='/images/outreach.webp'
							alt='Community outreach'
							loading='lazy'
							decoding='async'
							width='800'
							height='600'
						/>
					</div>
				</section>

				{/* JOIN */}
				<section className='join-section'>
					<div className='join-pattern' />

					<div className='section-kicker'>YOUR VOICE MATTERS</div>

					<h2>
						There is room
						<br />
						for <em>your contribution.</em>
					</h2>

					<p>
						Connect with a community committed to youth inclusion, leadership
						and positive development.
					</p>

					<Link
						className='btn-dark'
						to='/register'
					>
						Join the PYFG community
						<ArrowRight size={17} />
					</Link>

					<span className='join-watermark'>PYFG</span>
				</section>
			</main>

			<Footer />
		</>
	);
}
