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

@Entity('FollowRequests')
@Unique(['senderId', 'receiverId'])
export class FollowRequest {
  @PrimaryGeneratedColumn()
  id!: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @ManyToOne(() => User, (user) => user.followRequestsSent, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'senderId' })
  sender!: User;

  @Column({ type: 'integer' })
  senderId!: number;

  @ManyToOne(() => User, (user) => user.followRequestsReceived, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'receiverId' })
  receiver!: User;

  @Column({ type: 'integer' })
  receiverId!: number;
}
