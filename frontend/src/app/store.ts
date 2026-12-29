import {configureStore} from '@reduxjs/toolkit'
import {server} from '../shared/api/store'
import {lists} from '../features/browse'
export function createAppStore(){
 return configureStore({
   reducer:{lists,[server.reducerPath]:server.reducer},
   middleware:getDefault=>getDefault().concat(server.middleware),
   devTools:false
 })
}
export const store=createAppStore()
export type RootState=ReturnType<typeof store.getState>
export type AppDispatch=typeof store.dispatch
