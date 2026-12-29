import {formattedDeadline} from '../../../entities/meeting/deadline'
import { Copy, Check } from 'lucide-react'
import {useState} from 'react'
import type { Result } from '../../../entities/meeting'

export function CopyResult({ result }: { result: Result }) {
  const [state,setState]=useState<'ready'|'copied'|'error'>('ready')
  function copy(){
      const texts = result.tasks.map((t) => {
        const {day,time}=formattedDeadline(t)
        return [t.done ? '☑' : '☐', t.text, t.assignee, day, time].filter(Boolean).join(' · ')
      })
      if(!navigator.clipboard){setState('error');return}
      navigator.clipboard.writeText(
        [
          'Резюме встречи',
          result.summary,
          '',
          'Задачи',
          ...(texts.length ? texts : ['На встрече задачи не обсуждали.']),
        ].join('\n'),
      ).then(()=>setState('copied'),()=>setState('error'))
    }
  return (
    <button className="action" onClick={copy}>
      {state==='copied' ? <Check /> : <Copy />}
      {state==='copied' ? 'Скопировано' : state==='error' ? 'Повторить копирование' : 'Копировать'}
    </button>
  )
}
