import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { demoMember, initialPosts } from './data'
import type { Member, Post } from './data'
import { supabase, supabaseReady } from './supabase'
type Store = { user:Member|null; posts:Post[]; setPosts:(p:Post[])=>void; login:(email:string,password:string)=>Promise<void>; logout:()=>void; theme:string; setTheme:(v:string)=>void; notify:(s:string)=>void; notice:string }
const Ctx=createContext<Store|null>(null)
export function StoreProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<Member|null>(()=>{try{return JSON.parse(localStorage.getItem('apym-user')||'null')}catch{return null}})
 const [posts,setPosts]=useState<Post[]>(()=>{try{return JSON.parse(localStorage.getItem('apym-posts')||'null')||initialPosts}catch{return initialPosts}})
 const [theme,setTheme]=useState(localStorage.getItem('apym-theme')||'green')
 const [notice,setNotice]=useState('')
 useEffect(()=>localStorage.setItem('apym-posts',JSON.stringify(posts)),[posts])
 useEffect(()=>{localStorage.setItem('apym-theme',theme);document.documentElement.dataset.theme=theme},[theme])
 const notify=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(''),3200)}
 const login=async(email:string,password:string)=>{
   if(!email||!password)throw new Error('Enter your email and password.')
   if(supabaseReady && supabase){
     const {data,error}=await supabase.auth.signInWithPassword({email,password})
     if(error)throw error
     const profile={id:data.user.id,name:data.user.user_metadata.full_name||email.split('@')[0],email,role:'Member',chapter:'Unassigned'}
     setUser(profile);localStorage.setItem('apym-user',JSON.stringify(profile));return
   }
   const profile={...demoMember,email,name:email.split('@')[0].replace(/[._-]/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
   setUser(profile);localStorage.setItem('apym-user',JSON.stringify(profile))
 }
 const logout=async()=>{if(supabaseReady&&supabase)await supabase.auth.signOut();setUser(null);localStorage.removeItem('apym-user')}
 const value=useMemo(()=>({user,posts,setPosts,login,logout,theme,setTheme,notify,notice}),[user,posts,theme,notice])
 return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useStore(){const v=useContext(Ctx);if(!v)throw new Error('StoreProvider missing');return v}
