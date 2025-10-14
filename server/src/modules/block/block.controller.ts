import { Controller, Delete, Get, Param, Post, Request } from '@nestjs/common';
import { BlockService } from './block.service';

@Controller('block')
export class BlockController {
  constructor(private readonly blockService: BlockService) {}

  @Post('block/:blockedId')
  async blockUser(@Param('blockedId') blockedId: number, @Request() req) {
    const userId = req.user.id;
    return await this.blockService.blockUser(userId, blockedId);
  }

  @Delete('unblock/:blockedId')
  async unblockUser(@Param('blockedId') blockedId: number, @Request() req) {
    const userId = req.user.id;
    return await this.blockService.unblockUser(userId, blockedId);
  }

  @Get('blockedlist')
  async getBlockedUsers(@Request() req) {
    const userId = req.user.id;
    return await this.blockService.getBlockedUsers(userId);
  }
}
