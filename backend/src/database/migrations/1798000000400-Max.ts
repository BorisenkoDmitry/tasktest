import type { MigrationInterface, QueryRunner } from 'typeorm'
export class Max1798000000400 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`
 CREATE TABLE max_bot (
 owner integer PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(), bot bigint UNIQUE NOT NULL,
 username text NOT NULL, vault text NOT NULL, zone text NOT NULL,
 peer bigint, challenge text, expires timestamptz, mode text, marker bigint,
 health text NOT NULL DEFAULT 'pending', started timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner,id));
 CREATE TABLE max_event (
 owner integer NOT NULL, connection uuid NOT NULL, event text NOT NULL,
 created timestamptz DEFAULT now(), PRIMARY KEY(connection,event),
 FOREIGN KEY(owner,connection) REFERENCES max_bot(owner,id) ON DELETE CASCADE);
 CREATE TABLE max_session (
 owner integer NOT NULL, connection uuid NOT NULL, digest text PRIMARY KEY, launch text UNIQUE NOT NULL,
 expires timestamptz NOT NULL, FOREIGN KEY(owner,connection) REFERENCES max_bot(owner,id) ON DELETE CASCADE);
 `)
  }
  async down(db: QueryRunner) {
    await db.query('DROP TABLE max_session,max_event,max_bot')
  }
}
