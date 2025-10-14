import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { StoryService } from './story.service';
import { JwtGuard } from 'modules/auth/guards/jwt.guard';

@Controller('story')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @UseGuards(JwtGuard)
  @Post()
  async createStory(@Body('img') imgUrl: string, @Request() req) {
    const userId = req.user.id;
    return await this.storyService.createStory(userId, imgUrl);
  }

  @Get()
  @UseGuards(JwtGuard)
  async getActiveStories(@Request() req) {
    const userId = req.user.id;
    return await this.storyService.getActiveStories(userId);
  }

  @Delete('cleanup')
  async cleanupExpiredStories() {
    return await this.storyService.cleanupExpiredStories();
  }
}
