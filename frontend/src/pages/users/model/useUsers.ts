import {useState} from 'react'
import {sessionApi,type User} from '../../../entities/user'
import {server,useCommand} from '../../../shared/api/store'
import {requestApi} from '../../../shared/api/client'
import {message} from '../../../shared/api/errors'

export function useUsers(){
 const [page,go]=useState(1)
 const list=sessionApi.useUsersQuery(page)
 const [send,update]=useCommand()
 function toggle(user:User){
  if(user.status.id!==3&&!window.confirm('Заблокировать '+user.email+' и завершить все сессии?'))return
  send(dispatch=>dispatch(requestApi('users/'+user.id+'/access','PATCH',{status:user.status.id===3?1:3})).then(()=>{dispatch(server.util.invalidateTags(['Users']))}))
 }
 return {page,go,list,pending:update.isLoading,toggle,error:list.error||update.error?message(list.error??update.error):''}
}