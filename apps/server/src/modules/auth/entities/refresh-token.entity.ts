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
import { Session } from './session.entity.js';

@Entity({ name: 'refresh_tokens' })
@Index('idx_refresh_tokens_session_id', ['sessionId'])
@Index('uq_refresh_tokens_token_hash', ['tokenHash'], { unique: true })
@Index('uq_refresh_tokens_active_session', ['sessionId'], {
  unique: true,
  where: '"used_at" IS NULL',
})
@Check('chk_refresh_tokens_token_hash_not_blank', `btrim("token_hash") <> ''`)
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'session_id', type: 'uuid' })
  sessionId!: string;

  @ManyToOne(() => Session, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'session_id' })
  session?: Session;

  @Column({
    name: 'token_hash',
    type: 'varchar',
    length: 128,
    select: false,
  })
  tokenHash!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt!: Date | null;
}
