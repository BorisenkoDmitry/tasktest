import {it,expect} from 'vitest'
import {dateFromHeader,formattedDeadline,deadlineKey} from '../entities/meeting/deadline'
import type {Task} from '../entities/meeting'

const task:Task={id:'a',text:'Позвонить',assignee:null,deadline:'завтра в обед',done:false,deadlineRange:{
 startDate:'2026-09-15',endDate:'2026-09-15',startTime:'12:00',endTime:'14:00',approximate:true
}}
it('Дата берётся из заголовка расшифровки, дата выпуска в реплике не подменяет её',()=>{
 expect(dateFromHeader('Понедельник, 14 сентября 2026 года')).toBe('2026-09-14')
 expect(dateFromHeader('Дата встречи: 25.02.2026')).toBe('2026-02-25')
 expect(dateFromHeader('Ирина: Выпустим проект 22 сентября 2026 года.')).toBeUndefined()
 expect(dateFromHeader('31.02.2026')).toBeUndefined()
})
it('Время показывается только при наличии, сортировка учитывает год и месяц',()=>{
 expect(formattedDeadline(task)).toEqual({day:'15.09.2026',time:'≈ 12:00–14:00'})
 const span={...task,deadlineRange:{startDate:'2026-12-31',endDate:'2027-01-01',startTime:null,endTime:null,approximate:false}}
 expect(formattedDeadline(span)).toEqual({day:'31.12.2026 – 01.01.2027',time:''})
 expect(deadlineKey(task)!<deadlineKey(span)!).toBe(true)
 expect(formattedDeadline({...task,deadlineRange:null,deadline:null})).toEqual({day:'',time:''})
})
it('Отдельно отображает открытое окно и точный час',()=>{
 const exact={...task.deadlineRange!,startTime:'18:30',endTime:'18:30',approximate:false}
 expect(formattedDeadline({...task,deadlineRange:exact}).time).toBe('18:30')
 expect(formattedDeadline({...task,deadlineRange:{...exact,endTime:null}}).time).toBe('после 18:30')
 expect(formattedDeadline({...task,deadlineRange:{...exact,startTime:null}}).time).toBe('до 18:30')
})
