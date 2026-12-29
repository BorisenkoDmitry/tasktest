import {server} from '../../shared/api/store'
import {ApiError,requestApi,checkSession} from '../../shared/api/client'
import {useAppSelector,type AppThunk} from '../../shared/store/hooks'
import type {User} from './index'

const readSession=():AppThunk<Promise<User|null>>=>dispatch=>
 dispatch(checkSession()).then(available=>available?dispatch(requestApi<User>('auth/me')):null)
 .catch(error=>{
  if(error instanceof ApiError&&error.status===401)return null
  throw error
 })
const readAvatar=(path:string):AppThunk<Promise<string>>=>dispatch=>
 dispatch(requestApi<Blob>('files/'+encodeURIComponent(path.split('/').pop()!)))
 .then(blob=>new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(new Error('Ошибка чтения фото'))
    reader.readAsDataURL(blob)
 }))
export const sessionApi=server.injectEndpoints({
 endpoints:builder=>({
    me:builder.query<User|null,void>({query:readSession}),
    avatar:builder.query<string,string>({query:readAvatar,keepUnusedDataFor:10}),
    users:builder.query<{data:User[];hasNextPage:boolean},number>({
      query:page=>requestApi('users?limit=15&page='+page),providesTags:['Users']
    })
 })
})
const selectSession=sessionApi.endpoints.me.select()
export function useCurrentUser(){
 return useAppSelector(state=>selectSession(state).data)!
}
export function useSession(){
 const query=sessionApi.useMeQuery(undefined,{pollingInterval:0})
 return query
}
export function setProfile(user:User|null){
 return sessionApi.util.upsertQueryEntries([{endpointName:'me',arg:undefined,value:user}])
}
