import {useDispatch,useSelector} from 'react-redux'
import type {ThunkAction,UnknownAction} from '@reduxjs/toolkit'
export type {AppDispatch,RootState} from '../../app/store'
import type {AppDispatch,RootState} from '../../app/store'

export const useAppDispatch=useDispatch.withTypes<AppDispatch>()
export const useAppSelector=useSelector.withTypes<RootState>()
export type AppThunk<T>=ThunkAction<T,unknown,unknown,UnknownAction>
