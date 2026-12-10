import { Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import Home from './pages/Home'
import { Login, Register } from './pages/Auth'
import AppShell from './components/AppShell'
import Protected from './components/Protected'
import Dashboard from './pages/Dashboard'
import { Events, Feed, Groups, Meetings, Members, Notifications, Proposals, Settings } from './pages/Community'
function Toast(){const {notice}=useStore();return notice?<div className="toast-message">{notice}</div>:null}
function AppRoutes(){return <><Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/app" element={<Protected><AppShell/></Protected>}><Route index element={<Dashboard/>}/><Route path="feed" element={<Feed/>}/><Route path="groups" element={<Groups/>}/><Route path="meetings" element={<Meetings/>}/><Route path="proposals" element={<Proposals/>}/><Route path="events" element={<Events/>}/><Route path="members" element={<Members/>}/><Route path="notifications" element={<Notifications/>}/><Route path="settings" element={<Settings/>}/></Route><Route path="*" element={<Home/>}/></Routes><Toast/></>}
export default function App(){return <StoreProvider><AppRoutes/></StoreProvider>}
