import {authRequest,setToken} from '../../../shared/api/client'
import {setProfile,type User} from '../../../entities/user'
import type {AppThunk} from '../../../shared/store/hooks'
import type {Inputs,Mode} from './useAuth'

export function submitAuth(mode:Mode,values:Inputs,hash:string|null):AppThunk<Promise<void>> {
 return dispatch=>{
  const notify=()=>{window.dispatchEvent(new Event('account-changed'))}
  switch(mode){
   case 'login':return dispatch(authRequest<{token:string;user:User}>('email/login',values)).then(({token,user})=>{
    setToken(token)
    dispatch(setProfile(user))
    notify()
   })
   case 'register':return dispatch(authRequest('email/register',values))
   case 'forgot':return dispatch(authRequest('forgot/password',values))
   case 'reset':return dispatch(authRequest('reset/password',{hash,password:values.password})).then(notify)
   case 'confirm':return dispatch(authRequest('email/confirm',{hash}))
  }
 }
}
