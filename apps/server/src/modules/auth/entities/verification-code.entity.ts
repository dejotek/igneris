import { VerificationCodePurpose } from '@igneris/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

@Entity({ name: 'verification_codes' })
@Index('idx_verification_codes_user_purpose', ['userId', 'purpose'])
@Index('idx_verification_codes_expires_at', ['expiresAt'])
@Index('uq_verification_codes_active_user_purpose', ['userId', 'purpose'], {
  unique: true,
  where: '"used_at" IS NULL',
})
@Check('chk_verification_codes_code_hash_not_blank', `btrim("code_hash") <> ''`)
@Check('chk_verification_codes_attempts_non_negative', `"attempts" >= 0`)
@Check(
  'chk_verification_codes_expires_after_created',
  `"expires_at" > "created_at"`,
)
export class VerificationCode {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({
    type: 'enum',
    enum: VerificationCodePurpose,
    enumName: 'verification_code_purpose_enum',
  })
  purpose!: VerificationCodePurpose;

  @Column({
    name: 'code_hash',
    type: 'varchar',
    length: 128,
    select: false,
  })
  codeHash!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  attempts!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
