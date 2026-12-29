import type { MigrationInterface, QueryRunner } from 'typeorm'
import { resolveDeadline } from '../../tasks/deadline'

export class TaskBoard1798000000300 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`
 ALTER TABLE meeting_task ADD CONSTRAINT task_owner UNIQUE ("ownerId",id),
 ADD COLUMN status text NOT NULL DEFAULT 'todo' CHECK(status in ('todo','doing','done'));
 UPDATE meeting_task SET status='done' WHERE done;
 ALTER TABLE meeting_task ADD CONSTRAINT task_consistent CHECK(done=(status='done'));
 CREATE TABLE task_comment(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 "ownerId" integer NOT NULL,
 "taskId" uuid NOT NULL,
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000),
 "createdAt" timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY("ownerId","taskId") REFERENCES meeting_task("ownerId",id) ON DELETE CASCADE);
 CREATE INDEX task_thread ON task_comment("ownerId","taskId","createdAt");
 CREATE VIEW current_result AS
 SELECT DISTINCT ON ("ownerId","meetingId") * FROM meeting_result
 ORDER BY "ownerId","meetingId","generatedAt" DESC,id DESC;
 `)
    const rows = await db.query(`SELECT t.id,t.deadline,r."meetingDate"::text FROM meeting_task t
 JOIN meeting_result r ON (r."ownerId",r.id)=(t."ownerId",t."resultId")
 WHERE t.deadline IS NOT NULL AND t."deadlineRange" IS NULL`)
    for (const row of rows) {
      const range = resolveDeadline(row.deadline, row.meetingDate)
      if (range)
        await db.query('UPDATE meeting_task SET "deadlineRange"=$2 WHERE id=$1', [row.id, range])
    }
  }
  async down(db: QueryRunner) {
    await db.query(
      'DROP VIEW current_result; DROP TABLE task_comment; ALTER TABLE meeting_task DROP CONSTRAINT task_owner, DROP COLUMN status',
    )
  }
}
