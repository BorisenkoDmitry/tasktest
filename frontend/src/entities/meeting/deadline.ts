import type {Task} from './index'

export function calendarDate(iso:string){
 return iso.split('-').reverse().join('.')
}

export function formattedDeadline(task:Task){
 const range=task.deadlineRange
 if(!range)return {day:task.deadline??'',time:''}
 const {startDate,endDate,startTime,endTime,approximate}=range
 const day=startDate?calendarDate(startDate)+(endDate&&endDate!==startDate?' – '+calendarDate(endDate):''):''
 let time=''
 if(startTime&&endTime)time=startTime===endTime?startTime:startTime+'–'+endTime
 else if(startTime)time='после '+startTime
 else if(endTime)time='до '+endTime
 return {day,time:approximate&&time?'≈ '+time:time}
}

export function deadlineKey(task:Task){
 const r=task.deadlineRange
 if(!r?.startDate)return undefined
 return [r.startDate,r.startTime??r.endTime??'',r.endDate,r.endTime??''].join(' ')
}

export function calendarToday(now=new Date()){
 return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
}

const months='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')
export function dateFromHeader(text:string){
 const heading=text.slice(0,350).toLowerCase().split('\n').slice(0,4)
 for(const line of heading){
   const value=line.replace(/^[\s*#—-]*(?:(?:дата(?: встречи)?|понедельник|вторник|среда|четверг|пятница|суббота|воскресенье)[,: —-]*)?/,'').trim()
   const named=value.match(/^(\d{1,2})\s+([а-я]+)\s+([12]\d{3})(?!\d)/)
   const digits=value.match(/^(\d{1,2})[./](\d{1,2})[./]([12]\d{3})(?!\d)/)
   const parts=named??digits
   const month=named?months.indexOf(named[2])+1:Number(digits?.[2])
   const iso=parts?parts[3]+'-'+String(month).padStart(2,'0')+'-'+parts[1].padStart(2,'0'):value.match(/^\d{4}-\d\d-\d\d/)?.[0]
   if(iso&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso))return iso
 }
}
