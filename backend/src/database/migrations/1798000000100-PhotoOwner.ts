import { MigrationInterface, QueryRunner } from 'typeorm'
export class PhotoOwner1798000000100 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`ALTER TABLE file ADD "ownerId" integer REFERENCES "user"(id) ON DELETE CASCADE;
   UPDATE file f SET "ownerId"=u.id FROM "user" u WHERE u."photoId"=f.id;
   CREATE INDEX file_account ON file ("ownerId",path);`)
  }
  async down(db: QueryRunner) {
    await db.query('ALTER TABLE file DROP COLUMN "ownerId"')
  }
}
