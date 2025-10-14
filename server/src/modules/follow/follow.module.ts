import { Module } from '@nestjs/common';
import { FollowService } from './follow.service';
import { FollowController } from './follow.controller';
import { User } from 'entities/user.entity';
import { Follower } from 'entities/folower.entity';
import { FollowRequest } from 'entities/follow_request.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([User, Follower, FollowRequest])],
  controllers: [FollowController],
  providers: [FollowService],
})
export class FollowModule {}
