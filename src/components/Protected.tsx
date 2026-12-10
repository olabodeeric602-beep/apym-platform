import { Navigate } from 'react-router-dom'
import { useStore } from '../lib/store'
export default function Protected({children}:{children:React.ReactNode}){const {user}=useStore();return user?children:<Navigate to="/login" replace/>}
