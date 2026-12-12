import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
export default function Navbar() {
	const [open, setOpen] = useState(false);
	const nav = useNavigate();
	return (
		<header className='site-nav'>
			<Link
				to='/'
				className='brand'
			>
				<img src='/images/apym-logo.png' />
				<span>
					APYM<small>PROGRESSIVE YOUTHS</small>
				</span>
			</Link>
			<button
				className='mobile-toggle'
				onClick={() => setOpen(!open)}
			>
				{open ? <X /> : <Menu />}
			</button>
			<nav className={open ? 'nav-links show' : 'nav-links'}>
				<a
					href='/#about'
					onClick={() => setOpen(false)}
				>
					About
				</a>
				<a
					href='/#mission'
					onClick={() => setOpen(false)}
				>
					Our mission
				</a>
				<a
					href='/#chapters'
					onClick={() => setOpen(false)}
				>
					Chapters
				</a>
				<a
					href='/#leadership'
					onClick={() => setOpen(false)}
				>
					Leadership
				</a>
				<button
					className='btn-outline'
					onClick={() => nav('/login')}
				>
					Member portal <ArrowUpRight size={15} />
				</button>
				<button
					className='btn-primary nav-join'
					onClick={() => nav('/register')}
				>
					Join the movement
				</button>
			</nav>
		</header>
	);
}
