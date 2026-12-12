import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useRef, useEffect, useState } from 'react';
import type { Mesh } from 'three';
import * as THREE from 'three';

function NetworkOrb() {
	const groupRef = useRef<THREE.Group>(null);
	const meshRef = useRef<Mesh>(null);

	useFrame((_, delta) => {
		if (!groupRef.current || !meshRef.current) return;

		// Keep animation smooth even when frame rate changes.
		groupRef.current.rotation.y += delta * 0.09;
		meshRef.current.rotation.x += delta * 0.025;
	});

	const nodes = Array.from({ length: 18 }, (_, i) => {
		const angle = i * 2.399;
		const y = 1 - (i / 17) * 2;
		const radius = Math.sqrt(1 - y * y);

		return {
			position: [
				Math.cos(angle) * radius * 1.48,
				y * 1.48,
				Math.sin(angle) * radius * 1.48,
			] as [number, number, number],
			color: i % 4 === 0 ? '#f5bd43' : '#5fffd0',
		};
	});

	return (
		<group ref={groupRef}>
			{/* Main network structure */}
			<mesh ref={meshRef}>
				<icosahedronGeometry args={[1.45, 1]} />

				<meshStandardMaterial
					color='#0b7b65'
					wireframe
					emissive='#0bd49a'
					emissiveIntensity={0.7}
					roughness={0.7}
				/>
			</mesh>

			{/* Inner glowing structure */}
			<mesh>
				<icosahedronGeometry args={[1.27, 1]} />

				<meshBasicMaterial
					color='#10b981'
					wireframe
					transparent
					opacity={0.12}
					depthWrite={false}
				/>
			</mesh>

			{/* Network connection nodes */}
			{nodes.map((node, index) => (
				<mesh
					key={index}
					position={node.position}
				>
					<sphereGeometry args={[0.032, 6, 6]} />

					<meshBasicMaterial color={node.color} />
				</mesh>
			))}
		</group>
	);
}

function Scene() {
	const { invalidate } = useThree();

	useEffect(() => {
		// Initial render for demand-based rendering.
		invalidate();
	}, [invalidate]);

	return (
		<>
			<ambientLight intensity={1.1} />

			<pointLight
				position={[3, 3, 3]}
				intensity={1.3}
				color='#10b981'
			/>

			<NetworkOrb />
		</>
	);
}

function GlobeCanvas() {
	const [visible, setVisible] = useState(true);

	useEffect(() => {
		const element = document.querySelector('.globe');

		if (!element) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				setVisible(entry.isIntersecting);
			},
			{ threshold: 0.05 },
		);

		observer.observe(element);

		return () => observer.disconnect();
	}, []);

	return (
		<div className='globe'>
			<Canvas
				frameloop={visible ? 'always' : 'demand'}
				camera={{ position: [0, 0, 4.8], fov: 45 }}
				dpr={[1, 1.15]}
				gl={{
					antialias: false,
					alpha: true,
					powerPreference: 'low-power',
				}}
			>
				<Scene />
			</Canvas>
		</div>
	);
}

export default function Globe() {
	return <GlobeCanvas />;
}
