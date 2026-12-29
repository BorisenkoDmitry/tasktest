import {useCommand} from '../../../shared/api/store'
import {updatePhoto} from './updatePhoto'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { setProfile,useCurrentUser,type User } from '../../../entities/user'
import { requestApi } from '../../../shared/api/client'
import { message } from '../../../shared/api/errors'

const fullName = z.string().trim().min(1, 'Заполните поле').max(60, 'Максимум 60 символов')
const identity = z.object({ firstName: fullName, lastName: fullName })
const security = z
  .object({
    oldPassword: z.string().min(1, 'Введите текущий пароль'),
    password: z.string().min(8, 'Минимум 8 символов').max(64, 'Максимум 64 символа'),
    repeat: z.string(),
  })
  .refine((data) => data.password !== data.oldPassword, {
    path: ['password'],
    message: 'Выберите другой пароль',
  })
  .refine((data) => data.password === data.repeat, {
    path: ['repeat'],
    message: 'Пароли не совпадают',
  })

function useUpdate(){
 const [send,state]=useCommand()
 function mutate(values:Record<string,unknown>,handlers:{onSuccess:()=>void}){
   return send(dispatch=>dispatch(requestApi<User>('auth/me','PATCH',values)).then(user=>{
      dispatch(setProfile(user))
      handlers.onSuccess()
   }))
 }
 return {...state,mutate}
}
export function useIdentity() {
  const user = useCurrentUser()
  const form = useForm({
    resolver: zodResolver(identity),
    defaultValues: { firstName: user.firstName, lastName: user.lastName },
  })
  const update = useUpdate()
  return {
    form,
    submit: form.handleSubmit((values) =>
      update.mutate(values, { onSuccess: () => form.reset(values) }),
    ),
    busy: update.isLoading,
    error: update.error ? message(update.error):'',
    success: update.isSuccess && !form.formState.isDirty,
  }
}
export function usePassword() {
  const form = useForm({ resolver: zodResolver(security) })
  const update = useUpdate()
  return {
    form,
    busy: update.isLoading,
    success: update.isSuccess && !form.formState.isDirty,
    error: update.error ? message(update.error):'',
    submit: form.handleSubmit(({ oldPassword, password }) =>
      update.mutate({ oldPassword, password }, { onSuccess: () => form.reset() }),
    ),
  }
}
export function usePhoto() {
  const user = useCurrentUser()
  const [send,upload]=useCommand()
  return {user, change:(file:File|null)=>send(dispatch=>dispatch(updatePhoto(file)).then(updated=>{dispatch(setProfile(updated))})),busy:upload.isLoading,error:upload.error?message(upload.error):''}
}
