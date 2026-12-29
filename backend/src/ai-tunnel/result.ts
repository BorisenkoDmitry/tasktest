import {validRange,type DeadlineRange} from '../tasks/deadline'
export interface Minutes {
  summary: string
  tasks: { text: string; assignee: string | null; deadline: string | null; deadlineRange?: DeadlineRange | null }[]
}

const optionalText = { type: ['string', 'null'] }
export const format = {
  type: 'json_schema',
  json_schema: {
    name: 'meeting_minutes',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'tasks'],
      properties: {
        summary: { type: 'string' },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['text', 'assignee', 'deadline', 'deadlineRange'],
            properties: {
              text: { type: 'string' },
              assignee: optionalText,
              deadline: optionalText,
              deadlineRange: {
                type:['object','null'],additionalProperties:false,
                required:['startDate','endDate','startTime','endTime','approximate'],
                properties:{startDate:optionalText,endDate:optionalText,startTime:optionalText,endTime:optionalText,approximate:{type:'boolean'}}
              },
            },
          },
        },
      },
    },
  },
}

function field(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || value.includes('\0'))
    throw new Error('Invalid text')
  return value.trim()
}
export function parseMinutes(content: string): Minutes {
  const result = JSON.parse(content)
  if (
    !Array.isArray(result?.tasks) ||
    result.tasks.length > 150 ||
    Object.keys(result).length !== 2
  )
    throw new Error('Invalid result')
  return {
    summary: field(result.summary, 5000),
    tasks: result.tasks.map((item: Record<string, unknown>) => {
      if (!item || Object.keys(item).length !== ('deadlineRange' in item ? 4 : 3)) throw new Error('Invalid task')
      return {
        ...('deadlineRange' in item ? {deadlineRange:item.deadline===null?null:validRange(item.deadlineRange)}:{}),
        text: field(item.text, 700),
        assignee: item.assignee === null ? null : field(item.assignee, 120),
        deadline: item.deadline === null ? null : field(item.deadline, 120),
      }
    }),
  }
}
