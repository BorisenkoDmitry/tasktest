import { MigrationInterface, QueryRunner } from 'typeorm'

export class Meetings1798000000000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`
     CREATE TABLE meeting (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       "ownerId" integer NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
       title varchar(150) NOT NULL,
       transcript text NOT NULL CHECK (char_length(transcript) BETWEEN 1 AND 50000),
       "createdAt" timestamptz NOT NULL DEFAULT now(),
       "updatedAt" timestamptz NOT NULL DEFAULT now(),
       revision integer NOT NULL DEFAULT 1,
       UNIQUE ("ownerId", id)
     );
     CREATE INDEX meeting_list ON meeting ("ownerId", "updatedAt" DESC);
     CREATE TABLE meeting_result (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       "ownerId" integer NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
       "meetingId" uuid NOT NULL,
       "generatedAt" timestamptz NOT NULL DEFAULT now(),
       title varchar(150) NOT NULL,
       transcript text NOT NULL,
       summary text NOT NULL,
       UNIQUE ("ownerId", id),
       FOREIGN KEY ("ownerId","meetingId") REFERENCES meeting("ownerId",id) ON DELETE CASCADE
     );
     CREATE INDEX result_history ON meeting_result ("ownerId","generatedAt" DESC);
     CREATE INDEX result_versions ON meeting_result ("ownerId","meetingId","generatedAt" DESC);
     CREATE TABLE meeting_task (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       "ownerId" integer NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
       "resultId" uuid NOT NULL,
       position integer NOT NULL,
       text varchar(700) NOT NULL,
       assignee varchar(120),
       deadline varchar(120),
       done boolean NOT NULL DEFAULT false,
       UNIQUE ("ownerId","resultId",position),
       FOREIGN KEY ("ownerId","resultId") REFERENCES meeting_result("ownerId",id) ON DELETE CASCADE
     );
   `)
  }
  async down(db: QueryRunner) {
    await db.query('DROP TABLE meeting_task, meeting_result, meeting')
  }
}
