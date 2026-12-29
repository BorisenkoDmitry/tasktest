import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { resolveDeadline, type DeadlineRange } from '../tasks/deadline'
import { DataSource, EntityManager } from 'typeorm'
import { AiTunnelService } from '../ai-tunnel/ai-tunnel.service'
import { CreateMeetingDto, EditMeetingDto } from './dto/meeting.dto'

type Meeting = {
  id: string
  title: string
  transcript: string
  revision: number
  meetingDate: string
  createdAt: Date
  updatedAt: Date
}
type Result = {
  id: string
  meetingId: string
  title: string
  transcript: string
  summary: string
  generatedAt: Date
  meetingDate: string
}

function titleOf(dto: CreateMeetingDto) {
  return dto.title?.trim() || Array.from(dto.transcript.trim().split('\n')[0]).slice(0, 75).join('')
}
function conflict(): never {
  throw new ConflictException({ errors: { meeting: 'stale' } })
}

@Injectable()
export class MeetingsService {
  constructor(
    private readonly db: DataSource,
    private readonly ai: AiTunnelService,
  ) {}

  async create(owner: number, dto: CreateMeetingDto, db = this.db.manager) {
    const [record]: Pick<Meeting, 'id' | 'title' | 'revision' | 'meetingDate'>[] = await db.query(
      'INSERT INTO meeting ("ownerId",title,transcript,"meetingDate") VALUES ($1,$2,$3,COALESCE($4::date,CURRENT_DATE)) RETURNING id,title,revision,"meetingDate"::text',
      [owner, titleOf(dto), dto.transcript, dto.meetingDate],
    )
    return record
  }

  async list(owner: number) {
    // A changed transcript stays a draft until a result for that exact text is saved.
    return this.db.query(
      `
     SELECT m.id, m.title,m."meetingDate"::text,m."createdAt",m."updatedAt",r.summary,r."generatedAt",
       COUNT(t.id)::int AS total, COUNT(t.id) FILTER(WHERE t.done)::int AS completed
     FROM meeting m
     LEFT JOIN LATERAL (
       SELECT * FROM meeting_result x WHERE x."ownerId"=m."ownerId" AND x."meetingId"=m.id
       ORDER BY x."generatedAt" DESC,x.id DESC LIMIT 1
     ) r ON r.transcript=m.transcript AND r.title=m.title AND r."meetingDate"=m."meetingDate"
     LEFT JOIN meeting_task t ON t."ownerId"=m."ownerId" AND t."resultId"=r.id
     WHERE m."ownerId"=$1
     GROUP BY m.id,r.summary,r."generatedAt"
     ORDER BY m."updatedAt" DESC,m.id`,
      [owner],
    )
  }

  private async find(owner: number, id: string, db = this.db.manager) {
    const [meeting]: Meeting[] = await db.query(
      'SELECT id,title,transcript,revision,"meetingDate"::text,"createdAt","updatedAt" FROM meeting WHERE "ownerId"=$1 AND id=$2',
      [owner, id],
    )
    if (!meeting) throw new NotFoundException()
    return meeting
  }

  async edit(owner: number, id: string, dto: EditMeetingDto) {
    await this.db.transaction(async (db) => {
      await this.advance(db, owner, id, dto.revision, titleOf(dto), dto.transcript, dto.meetingDate)
    })
    return this.get(owner, id)
  }

  private async advance(
    db: EntityManager,
    owner: number,
    id: string,
    revision: number,
    title: string,
    transcript: string,
    meetingDate?: string,
  ) {
    const [, affected] = await db.query(
      `UPDATE meeting SET title=$4, transcript=$5,"meetingDate"=COALESCE($6::date,"meetingDate"),revision=revision+1,"updatedAt"=now()
      WHERE "ownerId"=$1 AND id=$2 AND revision=$3`,
      [owner, id, revision, title, transcript, meetingDate],
    )
    if (!affected) {
      await this.find(owner, id, db)
      conflict()
    }
  }

  async get(owner: number, id: string) {
    const meeting = await this.find(owner, id)
    const [latest]: Result[] = await this.db.query(
      `SELECT id,summary,"generatedAt","meetingDate"::text FROM meeting_result
     WHERE "ownerId"=$1 AND "meetingId"=$2 AND title=$3 AND transcript=$4 AND "meetingDate"=$5 AND id IN (SELECT id FROM current_result WHERE "ownerId"=$1 AND "meetingId"=$2)
     ORDER BY "generatedAt" DESC,id DESC LIMIT 1`,
      [owner, id, meeting.title, meeting.transcript, meeting.meetingDate],
    )
    const versions = await this.db.query(
      'SELECT id,"generatedAt" FROM meeting_result WHERE "ownerId"=$1 AND "meetingId"=$2 ORDER BY "generatedAt" DESC,id DESC',
      [owner, id],
    )
    return { ...meeting, versions, result: latest ? await this.withTasks(owner, latest) : null }
  }

  async history(owner: number) {
    return this.db.query(
      `SELECT r.id,r."meetingId",r.title,r.summary,r."generatedAt",r."meetingDate"::text,
    count(t.id)::int AS total FROM meeting_result r
    LEFT JOIN meeting_task t ON t."ownerId"=r."ownerId" AND t."resultId"=r.id
    WHERE r."ownerId"=$1 GROUP BY r.id ORDER BY r."generatedAt" DESC,r.id`,
      [owner],
    )
  }

  async version(owner: number, id: string) {
    const [result]: Result[] = await this.db.query(
      `SELECT id,"meetingId",summary,title,transcript,"generatedAt","meetingDate"::text
     FROM meeting_result WHERE "ownerId"=$1 AND id=$2`,
      [owner, id],
    )
    if (!result) throw new NotFoundException()
    const { meetingId, title, transcript } = result
    return {
      id: meetingId,
      title,
      transcript,
      meetingDate: result.meetingDate,
      result: await this.withTasks(owner, result),
    }
  }

  private async withTasks(owner: number, result: Result, db = this.db.manager) {
    const tasks: {
      id: string
      text: string
      assignee: string | null
      deadline: string | null
      deadlineRange: DeadlineRange | null
      done: boolean
    }[] = await db.query(
      `SELECT id,status,text,assignee,deadline,"deadlineRange",done FROM meeting_task
   WHERE "ownerId"=$1 AND "resultId"=$2 ORDER BY position`,
      [owner, result.id],
    )
    return {
      id: result.id,
      summary: result.summary,
      generatedAt: result.generatedAt,
      meetingDate: result.meetingDate,
      tasks: tasks.map((task) => ({
        ...task,
        deadlineRange: task.deadlineRange ?? resolveDeadline(task.deadline, result.meetingDate),
      })),
    }
  }

  async generate(owner: number, id: string, revision: number) {
    const meeting = await this.get(owner, id)
    if (meeting.revision !== revision) conflict()
    // A slow external call must not hold locks or a database connection.
    const minutes = await this.ai.summarize(meeting.transcript, meeting.meetingDate)
    const tasks = minutes.tasks.map((task) => ({
      ...task,
      deadlineRange: resolveDeadline(task.deadline, meeting.meetingDate, task.deadlineRange),
    }))
    return this.db.transaction(async (db) => {
      await this.advance(
        db,
        owner,
        id,
        revision,
        meeting.title,
        meeting.transcript,
        meeting.meetingDate,
      )
      const [result]: Result[] = await db.query(
        `INSERT INTO meeting_result ("ownerId","meetingId",title,transcript,summary,"meetingDate")
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,summary,"generatedAt","meetingDate"::text`,
        [owner, id, meeting.title, meeting.transcript, minutes.summary, meeting.meetingDate],
      )
      await db.query(
        `INSERT INTO meeting_task ("ownerId","resultId",position,text,assignee,deadline,"deadlineRange")
       SELECT $1,$2,ordinality,task->>'text',task->>'assignee',task->>'deadline',NULLIF(task->'deadlineRange','null'::jsonb)
       FROM jsonb_array_elements($3::jsonb) WITH ORDINALITY AS items(task,ordinality)`,
        [owner, result.id, JSON.stringify(tasks)],
      )
      return {
        ...meeting,
        versions: [{ id: result.id, generatedAt: result.generatedAt }, ...meeting.versions],
        revision: revision + 1,
        result: await this.withTasks(owner, result, db),
      }
    })
  }
}
