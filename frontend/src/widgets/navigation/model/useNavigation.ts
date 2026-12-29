import {useAppDispatch} from '../../../shared/store/hooks'
import {server,useCommand} from '../../../shared/api/store'
import {useNavigate} from 'react-router'
import {useCurrentUser} from '../../../entities/user'
import {requestApi,setToken} from '../../../shared/api/client'
import {message} from '../../../shared/api/errors'
import {clearLists} from '../../../features/browse'

export function useNavigation(){
 const user=useCurrentUser()
 const dispatch=useAppDispatch()
 const go=useNavigate()
 const [send,exit]=useCommand()
 function logout(){
   send(requestApi('auth/logout','POST')).then(state=>{
     if(state.error)return
     window.dispatchEvent(new Event('account-changed'))
     setToken('')
     dispatch(clearLists())
     dispatch(server.util.resetApiState())
     go('/auth/login',{replace:true})
   })
 }
 return {user,logout,pending:exit.isLoading,error:exit.isError?message(exit.error):''}
}