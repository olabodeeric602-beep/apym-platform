export type Member = { id:string; name:string; email:string; role:string; chapter:string; avatar?:string }
export type Post = { id:string; author:string; role:string; chapter:string; content:string; createdAt:string; likes:number; comments:number }
export const demoMember:Member = { id:'demo-member', name:'Demo Member', email:'member@apym.org', role:'Member', chapter:'Abia State' }
export const initialPosts:Post[] = [
 {id:'p1',author:'APYM Secretariat',role:'State Executive',chapter:'Abia State',content:'Welcome to the APYM digital community. This is a shared space for announcements, constructive conversations, ideas and community updates. Let us keep our discussions respectful and focused on our mission.',createdAt:new Date(Date.now()-3600000).toISOString(),likes:18,comments:4},
 {id:'p2',author:'Rivers State Chapter',role:'Chapter Update',chapter:'Rivers State',content:'Our chapter continues to strengthen connections among members and support the forum’s objectives through collaboration, learning and community participation.',createdAt:new Date(Date.now()-86400000).toISOString(),likes:12,comments:2}
]
export const chapters = ['Abia','Imo','Anambra','Rivers','Lagos','Abuja','Ghana','Dubai']
export const navItems = [
 ['Overview','/app'],['Community feed','/app/feed'],['Groups','/app/groups'],['Meetings','/app/meetings'],
 ['Proposals & ideas','/app/proposals'],['Events','/app/events'],['Members','/app/members'],['Notifications','/app/notifications'],['Settings','/app/settings']
] as const
