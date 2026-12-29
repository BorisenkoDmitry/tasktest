import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { z } from 'zod'
import { validDay } from '../../tasks/deadline'

export type Lookup = {
  field: 'meeting' | 'deadline' | 'all'
  date?: string | null
  term?: string | null
  status?: 'open' | 'done' | null
}
const schema = {
  field: z.enum(['meeting', 'deadline', 'all']),
  date: z.string().refine(validDay).nullish(),
  term: z.string().max(80).nullish(),
  status: z.enum(['open', 'done']).nullish(),
}
@Injectable()
export class ContextService {
  constructor(private db: DataSource) {}
  async select(owner: number, query: Lookup) {
    // The owner comes only from the bot binding. The tool has no account or SQL argument.
    const server = new McpServer({ name: 'next-step-read', version: '1.0.0' })
    const client = new Client({ name: 'max-reader', version: '1.0.0' })
    server.registerTool(
      'meeting_context',
      { inputSchema: schema, annotations: { readOnlyHint: true } },
      async (filter) => {
        const rows = await this.db.query(
          `SELECT r."meetingId",r.title,r."meetingDate"::text,left(r.summary,1800) AS summary,t.text,t.assignee,t."deadlineRange",t.deadline,t.status,
 (SELECT string_agg(left(c.body,300),E'\\n' ORDER BY c."createdAt") FROM (
 SELECT body,"createdAt" FROM task_comment WHERE "ownerId"=t."ownerId" AND "taskId"=t.id
 ORDER BY "createdAt" DESC LIMIT 3) c) AS comments
 FROM current_result r LEFT JOIN meeting_task t ON t."ownerId"=r."ownerId" AND t."resultId"=r.id
 WHERE r."ownerId"=$1
 AND ($2::date IS NULL OR ($3<>'deadline' AND r."meetingDate"=$2) OR
 ($3<>'meeting' AND $2::date BETWEEN (t."deadlineRange"->>'startDate')::date AND (t."deadlineRange"->>'endDate')::date))
 AND ($4::text IS NULL OR strpos(lower(concat_ws(' ',r.title,r.summary,t.text,t.assignee)),lower($4))>0 OR EXISTS (SELECT 1 FROM task_comment c WHERE (c."ownerId",c."taskId")=(t."ownerId",t.id) AND strpos(lower(c.body),lower($4))>0))
 AND ($5::text IS NULL OR t.done=($5='done'))
 ORDER BY r."meetingDate" DESC,r."meetingId",t.position LIMIT 81`,
          [owner, filter.date, filter.field, filter.term || null, filter.status],
        )
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ rows: rows.slice(0, 80), truncated: rows.length > 80 }),
            },
          ],
        }
      },
    )
    const [a, b] = InMemoryTransport.createLinkedPair()
    try {
      await server.connect(b)
      await client.connect(a)
      const response = await client.callTool({ name: 'meeting_context', arguments: query })
      if (
        response.isError ||
        !Array.isArray(response.content) ||
        response.content[0]?.type !== 'text'
      )
        throw new Error('Context unavailable')
      return JSON.parse(response.content[0].text) as {
        rows: { meetingId: string; title: string; meetingDate: string; summary?: string }[]
        truncated: boolean
      }
    } finally {
      await Promise.allSettled([client.close(), server.close()])
    }
  }
}
