import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Column,
  Unique,
} from 'typeorm';
import { User } from './user.entity';

@Entity('Blocks')
@Unique(['blockerId', 'blockedId'])
export class Block {
  @PrimaryGeneratedColumn()
  id!: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @ManyToOne(() => User, (user) => user.blocks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blockerId' })
  blocker!: User;

  @Column({ type: 'integer' })
  blockerId!: number;

  @ManyToOne(() => User, (user) => user.blockedBy, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blockedId' })
  blocked!: User;

  @Column({ type: 'integer' })
  blockedId!: number;
}
