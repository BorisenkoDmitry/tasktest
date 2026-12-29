import type {MigrationInterface,QueryRunner} from 'typeorm'
export class MaxOutbox1798000000500 implements MigrationInterface{
 async up(db:QueryRunner){
 await db.query('ALTER TABLE max_event ADD COLUMN pending text')
 }
 async down(db:QueryRunner){
 await db.query('ALTER TABLE max_event DROP COLUMN pending')
 }
}
