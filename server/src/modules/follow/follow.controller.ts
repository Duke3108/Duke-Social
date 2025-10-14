import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { FollowService } from './follow.service';
import { JwtGuard } from 'modules/auth/guards/jwt.guard';

@Controller('follow')
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  @Post('request/:receiverId')
  @UseGuards(JwtGuard)
  async sendFollow(@Param('receiverId') receiverId: number, @Request() req) {
    console.log(req.user.id);
    const senderId = req.user.id;
    return this.followService.sendFollowRequest(senderId, receiverId);
  }

  @Post('accept/:senderId')
  @UseGuards(JwtGuard)
  async accept(@Param('senderId') senderId: number, @Request() req) {
    const receiverId = req.user.id;
    return this.followService.acceptFollowRequest(receiverId, senderId);
  }

  @Delete('reject/:senderId')
  @UseGuards(JwtGuard)
  async reject(@Param('senderId') senderId: number, @Request() req) {
    const receiverId = req.user.id;
    return this.followService.rejectFollowRequest(receiverId, senderId);
  }

  @Get('requests/received')
  @UseGuards(JwtGuard)
  async getReceived(@Request() req) {
    const userId = req.user.id;
    return this.followService.getReceivedRequests(userId);
  }

  @Get('requests/sent')
  @UseGuards(JwtGuard)
  async getSent(@Request() req) {
    const userId = req.user.id;
    return this.followService.getSentRequests(userId);
  }
}
