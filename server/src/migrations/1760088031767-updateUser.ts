import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateUser1760088031767 implements MigrationInterface {
  name = 'UpdateUser1760088031767';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "location" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "school" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "company" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "social" character varying`,
    );
    await queryRunner.query(`ALTER TABLE "Users" ADD "bio" character varying`);
    await queryRunner.query(`ALTER TABLE "Users" ADD "birthday" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Users" ALTER COLUMN "password" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ALTER COLUMN "fullname" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ALTER COLUMN "phone" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" DROP COLUMN "willSyncFromMezon"`,
    );
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "birthday"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "bio"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "social"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "company"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "school"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "location"`);
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "avatar"`);
    await queryRunner.query(
      `ALTER TABLE "Users" DROP CONSTRAINT "UQ_ffc81a3b97dcbf8e320d5106c0d"`,
    );
    await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "username"`);
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "willSyncFromMezon" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "Users" ADD "avatar" text`);
    await queryRunner.query(
      `ALTER TABLE "Users" ADD "username" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "Users" ADD CONSTRAINT "UQ_ffc81a3b97dcbf8e320d5106c0d" UNIQUE ("username")`,
    );
  }
}
