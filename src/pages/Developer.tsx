import {
	ArrowUpRight,
	Code2,
	HeartHandshake,
	MessageCircle,
	Phone,
	Sparkles,
} from 'lucide-react';

export default function Developer() {
	return (
		<>
			<div className='page-heading'>
				<span className='section-kicker'>ABOUT THE DEVELOPER</span>
				<h1>Built with purpose. Designed for people.</h1>
			</div>

			<div className='developer-layout'>
				<section className='panel developer-hero'>
					<div className='developer-identity'>
						<div className='developer-monogram'>
							<span>EO</span>
							<i />
						</div>
						<div>
							<span className='section-kicker'>SOFTWARE DEVELOPER</span>
							<h2>Eric Olabode</h2>
							<p>Human-centred technology for communities and organisations.</p>
						</div>
					</div>

					<div className='developer-story'>
						<Code2 size={18} />
						<p>
							This APYM platform brings announcements, groups, meetings,
							proposals and member interactions into one reliable community
							space—built with clarity, accessibility and real-world usefulness
							at its core.
						</p>
					</div>
				</section>

				<section className='panel developer-values'>
					<div>
						<Sparkles />
						<h3>Creative engineering</h3>
						<p>Polished experiences without sacrificing clarity.</p>
					</div>
					<div>
						<HeartHandshake />
						<h3>People first</h3>
						<p>Technology designed around real needs.</p>
					</div>
					<div>
						<MessageCircle />
						<h3>Useful communication</h3>
						<p>Organised conversations that lead to action.</p>
					</div>
				</section>

				<section className='panel developer-contact'>
					<div className='developer-contact-heading'>
						<span className='developer-contact-icon'>
							<Phone />
						</span>
						<h2>Direct contact</h2>
					</div>
					<p>Start a conversation directly with Eric.</p>
					<div className='developer-contact-grid'>
						<a
							href='https://wa.me/2348129356924'
							target='_blank'
							rel='noreferrer'
						>
							<small>WHATSAPP</small>
							<b>0812 935 6924</b>
							<ArrowUpRight />
						</a>
						<a href='tel:+2348129356924'>
							<small>PHONE</small>
							<b>0812 935 6924</b>
							<Phone />
						</a>
					</div>
				</section>
			</div>
		</>
	);
}
