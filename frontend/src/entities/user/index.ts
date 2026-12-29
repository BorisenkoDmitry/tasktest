export interface User {
  id: number
  email: string
  firstName: string
  lastName: string
  photo?: { id: string; path: string } | null
  role: { id: number }
  status: { id: number }
}
export {useSession,useCurrentUser,setProfile,sessionApi} from './session'
