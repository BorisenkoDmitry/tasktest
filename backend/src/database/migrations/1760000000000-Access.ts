import { MigrationInterface, QueryRunner } from 'typeorm';

export class Access1760000000000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`INSERT INTO "role" (id,name) VALUES (1,'Admin'),(2,'User')`);
    await db.query(`INSERT INTO "status" (id,name) VALUES (1,'Active'),(2,'Inactive'),(3,'Blocked')`);
  }

  async down(db: QueryRunner) {
    await db.query('DELETE FROM "status" WHERE id IN (1,2,3)');
    await db.query('DELETE FROM "role" WHERE id IN (1,2)');
  }
}
