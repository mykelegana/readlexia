import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797323289950 implements MigrationInterface {
  name = 'InitialSchema1797323289950';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`users\` (\`id\` char(36) NOT NULL, \`email\` varchar(254) NOT NULL, \`password_hash\` varchar(60) NOT NULL, \`display_name\` varchar(100) NOT NULL, \`role\` enum ('user', 'evaluator', 'admin') NOT NULL DEFAULT 'user', \`is_active\` tinyint NOT NULL DEFAULT 1, \`consent_given\` tinyint NOT NULL DEFAULT 0, \`last_sync_at\` datetime(3) NULL, \`token_version\` int UNSIGNED NOT NULL DEFAULT '0', \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`password_reset_codes\` (\`user_id\` char(36) NOT NULL, \`code_hash\` char(64) NOT NULL, \`expires_at\` datetime(3) NOT NULL, \`attempts\` tinyint UNSIGNED NOT NULL DEFAULT '0', \`created_at\` datetime(3) NOT NULL, PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`refresh_tokens\` (\`id\` char(36) NOT NULL, \`user_id\` char(36) NOT NULL, \`family_id\` char(36) NOT NULL, \`token_hash\` char(64) NOT NULL, \`expires_at\` datetime(3) NOT NULL, \`revoked_at\` datetime(3) NULL, \`replaced_by_id\` char(36) NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX \`IDX_refresh_tokens_family\` (\`family_id\`), UNIQUE INDEX \`IDX_a7838d2ba25be1342091b6695f\` (\`token_hash\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`skills\` (\`id\` int UNSIGNED NOT NULL, \`level_no\` tinyint UNSIGNED NOT NULL, \`name\` varchar(100) NOT NULL, \`order_index\` smallint UNSIGNED NOT NULL, \`p_init\` double NOT NULL, \`p_learn\` double NOT NULL, \`p_slip\` double NOT NULL, \`p_guess\` double NOT NULL, \`review_status\` enum ('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending', \`reviewed_by\` char(36) NULL, \`reviewed_at\` datetime(3) NULL, \`content_version\` int UNSIGNED NOT NULL DEFAULT '1', \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), UNIQUE INDEX \`IDX_0a1dc9ca3b12e81682a0451d2f\` (\`order_index\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`word_bank_items\` (\`id\` int UNSIGNED NOT NULL AUTO_INCREMENT, \`skill_id\` int UNSIGNED NOT NULL, \`word\` varchar(64) NOT NULL, \`graphemes\` varchar(255) NOT NULL, \`syllables\` varchar(255) NOT NULL, \`is_pseudo_word\` tinyint NOT NULL DEFAULT 0, \`is_high_frequency\` tinyint NOT NULL DEFAULT 0, \`review_status\` enum ('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending', \`reviewed_by\` char(36) NULL, \`reviewed_at\` datetime(3) NULL, \`content_version\` int UNSIGNED NOT NULL DEFAULT '1', \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), UNIQUE INDEX \`UQ_word_bank_items_skill_word\` (\`skill_id\`, \`word\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`feedback\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NULL, \`category\` enum ('question', 'problem', 'idea', 'other') NOT NULL, \`message\` text NOT NULL, \`reply_email\` varchar(254) NULL, \`status\` enum ('new', 'in_progress', 'resolved') NOT NULL DEFAULT 'new', \`admin_note\` text NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`exercise_attempts\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NOT NULL, \`skill_id\` int UNSIGNED NOT NULL, \`word_item_id\` int UNSIGNED NOT NULL, \`exercise_type\` enum ('phoneme_segmentation', 'sound_blending', 'syllable_types', 'pseudo_word_decoding') NOT NULL, \`is_correct\` tinyint NOT NULL, \`response_time_ms\` int UNSIGNED NOT NULL, \`replay_count\` smallint UNSIGNED NOT NULL DEFAULT '0', INDEX \`IDX_exercise_attempts_user_skill\` (\`user_id\`, \`skill_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`generated_passages\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NOT NULL, \`skill_id\` int UNSIGNED NOT NULL, \`passage_text\` text NOT NULL, \`passed_word_check\` tinyint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`reading_settings\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NOT NULL, \`font_family\` varchar(40) NOT NULL, \`font_size\` smallint UNSIGNED NOT NULL, \`line_spacing\` double NOT NULL, \`letter_spacing\` double NOT NULL, \`word_spacing\` double NOT NULL, \`background_theme\` enum ('light', 'dark', 'beige', 'high_contrast') NOT NULL, \`ruler_enabled\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_reading_settings_user\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`review_items\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NOT NULL, \`word_item_id\` int UNSIGNED NOT NULL, \`due_at\` datetime(3) NOT NULL, \`interval_days\` int UNSIGNED NOT NULL, \`repetition_count\` int UNSIGNED NOT NULL DEFAULT '0', INDEX \`IDX_review_items_user_due\` (\`user_id\`, \`due_at\`), UNIQUE INDEX \`UQ_review_items_user_word\` (\`user_id\`, \`word_item_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`skill_mastery\` (\`id\` char(36) NOT NULL, \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), \`user_id\` char(36) NOT NULL, \`skill_id\` int UNSIGNED NOT NULL, \`p_known\` double NOT NULL, \`status\` enum ('locked', 'practicing', 'mastered', 'review') NOT NULL DEFAULT 'locked', \`attempt_count\` int UNSIGNED NOT NULL DEFAULT '0', UNIQUE INDEX \`UQ_skill_mastery_user_skill\` (\`user_id\`, \`skill_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_codes\` ADD CONSTRAINT \`FK_421ca49f5a7b180365035267ca6\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`refresh_tokens\` ADD CONSTRAINT \`FK_3ddc983c5f7bcf132fd8732c3f4\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`skills\` ADD CONSTRAINT \`FK_62c0e978080931d2eba40014500\` FOREIGN KEY (\`reviewed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`word_bank_items\` ADD CONSTRAINT \`FK_22d7e07df0a66d9cbccf5e66b46\` FOREIGN KEY (\`skill_id\`) REFERENCES \`skills\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`word_bank_items\` ADD CONSTRAINT \`FK_a56e5717f82950dc6987a287166\` FOREIGN KEY (\`reviewed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`feedback\` ADD CONSTRAINT \`FK_121c67d42dd543cca0809f59901\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` ADD CONSTRAINT \`FK_fc2d57d61a08d6af2f5ede7ab26\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` ADD CONSTRAINT \`FK_d30b964cc47c650955cb1799645\` FOREIGN KEY (\`skill_id\`) REFERENCES \`skills\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` ADD CONSTRAINT \`FK_c30dbc6718a5a48f05b834f15f0\` FOREIGN KEY (\`word_item_id\`) REFERENCES \`word_bank_items\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`generated_passages\` ADD CONSTRAINT \`FK_233d0471bcdf1ddfc1edf707568\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`generated_passages\` ADD CONSTRAINT \`FK_0a7d2e2bb96ea4f0aac740b1287\` FOREIGN KEY (\`skill_id\`) REFERENCES \`skills\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`reading_settings\` ADD CONSTRAINT \`FK_fc079449128a3a294c577edcf3e\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`review_items\` ADD CONSTRAINT \`FK_59331b413929e3a4f65e5ececb7\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`review_items\` ADD CONSTRAINT \`FK_72758281a0521a23d5fa7edfbbe\` FOREIGN KEY (\`word_item_id\`) REFERENCES \`word_bank_items\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`skill_mastery\` ADD CONSTRAINT \`FK_3ccb830ad938bb1afefe0a0c7a0\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`skill_mastery\` ADD CONSTRAINT \`FK_17683a002709e15f225f1846834\` FOREIGN KEY (\`skill_id\`) REFERENCES \`skills\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`skill_mastery\` DROP FOREIGN KEY \`FK_17683a002709e15f225f1846834\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`skill_mastery\` DROP FOREIGN KEY \`FK_3ccb830ad938bb1afefe0a0c7a0\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`review_items\` DROP FOREIGN KEY \`FK_72758281a0521a23d5fa7edfbbe\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`review_items\` DROP FOREIGN KEY \`FK_59331b413929e3a4f65e5ececb7\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`reading_settings\` DROP FOREIGN KEY \`FK_fc079449128a3a294c577edcf3e\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`generated_passages\` DROP FOREIGN KEY \`FK_0a7d2e2bb96ea4f0aac740b1287\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`generated_passages\` DROP FOREIGN KEY \`FK_233d0471bcdf1ddfc1edf707568\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` DROP FOREIGN KEY \`FK_c30dbc6718a5a48f05b834f15f0\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` DROP FOREIGN KEY \`FK_d30b964cc47c650955cb1799645\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`exercise_attempts\` DROP FOREIGN KEY \`FK_fc2d57d61a08d6af2f5ede7ab26\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`feedback\` DROP FOREIGN KEY \`FK_121c67d42dd543cca0809f59901\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`word_bank_items\` DROP FOREIGN KEY \`FK_a56e5717f82950dc6987a287166\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`word_bank_items\` DROP FOREIGN KEY \`FK_22d7e07df0a66d9cbccf5e66b46\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`skills\` DROP FOREIGN KEY \`FK_62c0e978080931d2eba40014500\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`refresh_tokens\` DROP FOREIGN KEY \`FK_3ddc983c5f7bcf132fd8732c3f4\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_codes\` DROP FOREIGN KEY \`FK_421ca49f5a7b180365035267ca6\``,
    );
    await queryRunner.query(`DROP INDEX \`UQ_skill_mastery_user_skill\` ON \`skill_mastery\``);
    await queryRunner.query(`DROP TABLE \`skill_mastery\``);
    await queryRunner.query(`DROP INDEX \`UQ_review_items_user_word\` ON \`review_items\``);
    await queryRunner.query(`DROP INDEX \`IDX_review_items_user_due\` ON \`review_items\``);
    await queryRunner.query(`DROP TABLE \`review_items\``);
    await queryRunner.query(`DROP INDEX \`UQ_reading_settings_user\` ON \`reading_settings\``);
    await queryRunner.query(`DROP TABLE \`reading_settings\``);
    await queryRunner.query(`DROP TABLE \`generated_passages\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_exercise_attempts_user_skill\` ON \`exercise_attempts\``,
    );
    await queryRunner.query(`DROP TABLE \`exercise_attempts\``);
    await queryRunner.query(`DROP TABLE \`feedback\``);
    await queryRunner.query(`DROP INDEX \`UQ_word_bank_items_skill_word\` ON \`word_bank_items\``);
    await queryRunner.query(`DROP TABLE \`word_bank_items\``);
    await queryRunner.query(`DROP INDEX \`IDX_0a1dc9ca3b12e81682a0451d2f\` ON \`skills\``);
    await queryRunner.query(`DROP TABLE \`skills\``);
    await queryRunner.query(`DROP INDEX \`IDX_a7838d2ba25be1342091b6695f\` ON \`refresh_tokens\``);
    await queryRunner.query(`DROP INDEX \`IDX_refresh_tokens_family\` ON \`refresh_tokens\``);
    await queryRunner.query(`DROP TABLE \`refresh_tokens\``);
    await queryRunner.query(`DROP TABLE \`password_reset_codes\``);
    await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
    await queryRunner.query(`DROP TABLE \`users\``);
  }
}
