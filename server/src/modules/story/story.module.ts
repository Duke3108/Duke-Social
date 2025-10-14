import { Module } from '@nestjs/common';
import { StoryService } from './story.service';
import { StoryController } from './story.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'entities/user.entity';
import { Story } from 'entities/story.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Story])],
  controllers: [StoryController],
  providers: [StoryService],
})
export class StoryModule {}
