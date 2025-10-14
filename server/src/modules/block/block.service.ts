import { BadRequestException, Injectable } from '@nestjs/common';
import { Block } from 'entities/block.entity';
import { User } from 'entities/user.entity';
import { GenericRepository } from 'repositories/genericRepository';
import { EntityManager } from 'typeorm';

@Injectable()
export class BlockService {
  private readonly userRepository: GenericRepository<User>;
  private readonly blockRepository: GenericRepository<Block>;

  constructor(manager: EntityManager) {
    this.userRepository = new GenericRepository(User, manager);
    this.blockRepository = new GenericRepository(Block, manager);
  }

  // Block 1 người dùng khác
  async blockUser(blockerId: number, blockedId: number): Promise<Block> {
    if (blockerId === blockedId)
      throw new BadRequestException('Không thể chặn chính mình');

    const blocker = await this.userRepository.findOne({
      where: { id: blockerId },
    });
    const blocked = await this.userRepository.findOne({
      where: { id: blockedId },
    });

    if (!blocker || !blocked)
      throw new BadRequestException('Người dùng không tồn tại');

    const existed = await this.blockRepository.findOne({
      where: { blockerId, blockedId },
    });

    if (existed) throw new BadRequestException('Bạn đã chặn người này rồi');

    return await this.blockRepository.create({ blockerId, blockedId });
  }

  // Bỏ chặn người dùng
  async unblockUser(blockerId: number, blockedId: number): Promise<void> {
    const existed = await this.blockRepository.findOne({
      where: { blockerId, blockedId },
    });

    if (!existed) throw new BadRequestException('Bạn chưa chặn người này');

    await this.blockRepository.delete(existed.id);
  }

  // Lấy danh sách những người mình chặn
  async getBlockedUsers(blockerId: number): Promise<User[]> {
    const blocks = await this.blockRepository.find({
      where: { blockerId },
      relations: ['blocked'],
    });

    return blocks.map((b) => b.blocked);
  }
}
