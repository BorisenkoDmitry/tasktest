import {useCommand} from '../../../shared/api/store'
import {submitAuth} from './submitAuth'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import { isFailure,message } from '../../../shared/api/errors'


const email = z.string().trim().email('Проверьте адрес почты').toLowerCase()
const password = z.string().min(8, 'Минимум 8 символов').max(64, 'Максимум 64 символа')
const name = z.string().trim().min(1, 'Заполните поле').max(60, 'Максимум 60 символов')
export const names = { firstName: name, lastName: name }
const schemas = {
  login: z.object({ email, password: z.string().min(1, 'Введите пароль') }),
  register: z.object({ email, password, ...names }),
  forgot: z.object({ email }),
  reset: z.object({ password }),
  confirm: z.object({}),
}
export type Mode = keyof typeof schemas
export type Inputs = { email: string; password: string; firstName: string; lastName: string }
export function useAuth(mode: Mode) {
  const [send,mutation]=useCommand()
  const form = useForm<Inputs>({
    resolver: zodResolver(schemas[mode] as z.ZodType<Inputs, Inputs>),
  })
  function submit(values:Inputs){
    const hash=new URLSearchParams(location.search).get('hash')
    return send(submitAuth(mode,values,hash)).then(result=>{
       if(!result.error)return
       const e=result.error
       if(isFailure(e) && e.fields.email && e.fields.email!=='incorrectEmailOrPassword'){
        form.setError('email',{message:message(e)},{shouldFocus:true})
       }else form.setError('root',{message:message(e)})
    })
  }
  return {
    register: form.register,
    errors: form.formState.errors,
    busy: mutation.isLoading,
    done: mutation.isSuccess,
    submit: form.handleSubmit(submit),
  }
}
