import { MigrationInterface, QueryRunner } from 'typeorm'

export class MeetingDates1798000000200 implements MigrationInterface {
 async up(db: QueryRunner) {
   await db.query(`
     ALTER TABLE meeting ADD "meetingDate" date;
     UPDATE meeting SET "meetingDate"=("createdAt" AT TIME ZONE 'UTC')::date;
     ALTER TABLE meeting ALTER COLUMN "meetingDate" SET NOT NULL;
     ALTER TABLE meeting_result ADD "meetingDate" date;
     UPDATE meeting_result r SET "meetingDate"=m."meetingDate"
       FROM meeting m WHERE r."ownerId"=m."ownerId" AND r."meetingId"=m.id;
     ALTER TABLE meeting_result ALTER COLUMN "meetingDate" SET NOT NULL;
     ALTER TABLE meeting_task ADD "deadlineRange" jsonb;
   `)
 }
 async down(db:QueryRunner){
   await db.query(`ALTER TABLE meeting_task DROP COLUMN "deadlineRange";
    ALTER TABLE meeting_result DROP COLUMN "meetingDate";
    ALTER TABLE meeting DROP COLUMN "meetingDate";`)
 }
}
