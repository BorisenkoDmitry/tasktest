import { resolveDeadline } from './deadline'
import { Injectable, NotFoundException } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { TaskDto } from './dto/task.dto'

@Injectable()
export class TasksService {
  constructor(private readonly db: DataSource) {}
  list(owner: number) {
    return this.db.query(
      `SELECT t.id,t."resultId",t.text,t.assignee,t.deadline,t."deadlineRange",t.status,t.done,r."meetingId",r.title,r."meetingDate"::text FROM current_result r
 JOIN meeting_task t ON (t."ownerId",t."resultId")=(r."ownerId",r.id)
 WHERE r."ownerId"=$1 ORDER BY t."deadlineRange"->>'startDate' NULLS LAST,
 COALESCE(t."deadlineRange"->>'startTime',t."deadlineRange"->>'endTime') NULLS LAST,t.id`,
      [owner],
    )
  }
  async comments(owner: number, id: string) {
    const [task] = await this.db.query('SELECT id FROM meeting_task WHERE "ownerId"=$1 AND id=$2', [
      owner,
      id,
    ])
    if (!task) throw new NotFoundException()
    return this.db.query(
      `SELECT c.id,c.body,c."createdAt",COALESCE(u."firstName",u.email) author
 FROM task_comment c JOIN "user" u ON u.id=c."ownerId"
 WHERE c."ownerId"=$1 AND c."taskId"=$2 ORDER BY c."createdAt",c.id`,
      [owner, id],
    )
  }
  async comment(owner: number, id: string, body: string) {
    const [comment] = await this.db.query(
      `INSERT INTO task_comment ("ownerId","taskId",body)
 SELECT "ownerId",id,$3 FROM meeting_task WHERE "ownerId"=$1 AND id=$2 RETURNING id`,
      [owner, id, body.trim()],
    )
    if (!comment) throw new NotFoundException()
    return comment
  }
  async create(owner: number, resultId: string, dto: TaskDto) {
    return this.db.transaction(async (db) => {
      const [result] = await db.query(
        'SELECT id, "meetingDate"::text FROM meeting_result WHERE "ownerId"=$1 AND id=$2 FOR UPDATE',
        [owner, resultId],
      )
      if (!result) throw new NotFoundException()
      const [row] = await db.query(
        `INSERT INTO meeting_task ("ownerId","resultId",position,text,assignee,deadline,"deadlineRange",status,done)
       SELECT $1,$2,COALESCE(MAX(position),0)+1,$3,$4,$5,$6,$7::varchar,($7::varchar='done') FROM meeting_task
       WHERE "ownerId"=$1 AND "resultId"=$2 RETURNING id,text,assignee,deadline,"deadlineRange",status,done`,
        [
          owner,
          resultId,
          dto.text.trim(),
          dto.assignee?.trim() || null,
          dto.deadline?.trim() || null,
          resolveDeadline(dto.deadline, result.meetingDate),
          dto.status ?? 'todo',
        ],
      )
      return row
    })
  }
  async update(owner: number, id: string, dto: TaskDto) {
    const [result] = await this.db.query(
      `SELECT r."meetingDate"::text FROM meeting_result r
      JOIN meeting_task t ON t."ownerId"=r."ownerId" AND r.id=t."resultId"
      WHERE t."ownerId"=$1 AND t.id=$2`,
      [owner, id],
    )
    if (!result) throw new NotFoundException()
    const deadline = dto.deadline?.trim() || null
    const [rows] = await this.db.query(
      `UPDATE meeting_task SET text=$3,assignee=$4,deadline=$5::varchar,"deadlineRange"=CASE WHEN deadline IS NOT DISTINCT FROM $5 THEN "deadlineRange" ELSE $6::jsonb END, status=COALESCE($7,status),done=COALESCE($7,status)='done'
    WHERE "ownerId"=$1 AND id=$2 RETURNING id,text,assignee,deadline,"deadlineRange",status,done`,
      [
        owner,
        id,
        dto.text.trim(),
        dto.assignee?.trim() || null,
        deadline,
        resolveDeadline(deadline, result.meetingDate),
        dto.status,
      ],
    )
    if (!rows.length) throw new NotFoundException()
    return rows[0]
  }
  async setStatus(owner: number, id: string, status: string) {
    const [rows] = await this.db.query(
      'UPDATE meeting_task SET done=($3=\'done\'),status=$3 WHERE "ownerId"=$1 AND id=$2 RETURNING id,done,status',
      [owner, id, status],
    )
    if (!rows.length) throw new NotFoundException()
    return rows[0]
  }
}
