import {requestApi} from '../../../shared/api/client'
import type {User} from '../../../entities/user'
import type {AppThunk} from '../../../shared/store/hooks'

export function updatePhoto(file:File|null):AppThunk<Promise<User>>{
 return dispatch=>{
    const change=(photo:{id:string}|null)=>dispatch(requestApi<User>('auth/me','PATCH',{photo}))
    if(!file)return change(null)
    if(!['image/png','image/jpeg','image/gif'].includes(file.type))throw Error('Выберите PNG, JPEG или GIF.')
    if(file.size>5*1024*1024)throw Error('Допустимый размер файла — до 5 МБ.')
    const body=new FormData()
    body.append('file',file)
    return dispatch(requestApi<{file:{id:string}}>('files/upload','POST',body)).then(({file})=>change({id:file.id}))
 }
}
