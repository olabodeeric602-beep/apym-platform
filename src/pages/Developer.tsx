import {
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
				<h1>Built with purpose by Eric Olabode</h1>
				<p>
					A passionate programmer creating practical, human-centred digital
					experiences for communities and organisations.
				</p>
			</div>

			<div className='developer-layout'>
				<section className='panel developer-intro'>
					<div className='developer-mark'>
						<Code2 />
					</div>
					<span className='section-kicker'>ERIC OLABODE</span>
					<h2>Technology that strengthens people and communities.</h2>
					<p>
						Eric Olabode is passionate about translating meaningful ideas into
						reliable software. His approach combines clean engineering,
						thoughtful interface design and a strong focus on accessibility,
						performance and real-world usefulness.
					</p>
					<p>
						This APYM platform was designed to reduce dependence on scattered
						WhatsApp conversations by bringing announcements, groups, meetings,
						ideas and member interactions into one organised community space.
					</p>
				</section>

				<section className='panel developer-values'>
					<div>
						<Sparkles />
						<h3>Creative engineering</h3>
						<p>Building polished experiences without sacrificing clarity.</p>
					</div>
					<div>
						<HeartHandshake />
						<h3>People first</h3>
						<p>Designing around the needs of real members and leaders.</p>
					</div>
					<div>
						<MessageCircle />
						<h3>Useful communication</h3>
						<p>Turning fragmented conversations into organised action.</p>
					</div>
				</section>

				<section className='panel developer-contact'>
					<div>
						<Phone />
						<h2>Direct contact</h2>
					</div>
					<p>Contact Eric directly through WhatsApp or phone.</p>
					<div className='developer-contact-grid'>
						<a
							href='https://wa.me/2348129356924'
							target='_blank'
							rel='noreferrer'
						>
							<small>WHATSAPP</small>
							<b>0812 935 6924</b>
						</a>
						<a href='tel:+2348129356924'>
							<small>PHONE</small>
							<b>0812 935 6924</b>
						</a>
					</div>
				</section>
			</div>
		</>
	);
}
