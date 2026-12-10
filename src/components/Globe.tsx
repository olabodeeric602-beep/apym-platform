import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Sphere, Stars } from '@react-three/drei'
import { useRef } from 'react'
import type { Mesh } from 'three'
function NetworkOrb(){
 const ref=useRef<Mesh>(null)
 useFrame((_,d)=>{if(ref.current){ref.current.rotation.y+=d*.11;ref.current.rotation.x+=d*.035}})
 return <group>
  <Float speed={1.2} rotationIntensity={.25} floatIntensity={.35}>
   <mesh ref={ref}><icosahedronGeometry args={[1.45,2]}/><meshStandardMaterial color="#0b7b65" wireframe emissive="#0bd49a" emissiveIntensity={1.1}/></mesh>
   <mesh><icosahedronGeometry args={[1.28,1]}/><meshBasicMaterial color="#10b981" wireframe transparent opacity={.16}/></mesh>
   {Array.from({length:22},(_,i)=>{const a=i*2.399;const y=1-(i/21)*2;const r=Math.sqrt(1-y*y);return <mesh key={i} position={[Math.cos(a)*r*1.48,y*1.48,Math.sin(a)*r*1.48]}><sphereGeometry args={[.035,10,10]}/><meshBasicMaterial color={i%4===0?'#f5bd43':'#5fffd0'}/></mesh>})}
  </Float>
 </group>
}
export default function Globe(){return <div className="globe"><Canvas camera={{position:[0,0,4.8]}} dpr={[1,1.5]}><ambientLight intensity={1.3}/><pointLight position={[3,3,3]} intensity={2} color="#10b981"/><Stars radius={70} depth={35} count={650} factor={2}/><NetworkOrb/></Canvas></div>}
