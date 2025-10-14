import { BadGatewayException, Injectable } from '@nestjs/common';
import { Story } from 'entities/story.entity';
import { User } from 'entities/user.entity';
import { GenericRepository } from 'repositories/genericRepository';
import { EntityManager, LessThan, MoreThan } from 'typeorm';

@Injectable()
export class StoryService {
  private readonly userRepository: GenericRepository<User>;
  private readonly storyRepository: GenericRepository<Story>;

  constructor(manager: EntityManager) {
    this.userRepository = new GenericRepository(User, manager);
    this.storyRepository = new GenericRepository(Story, manager);
  }

  async createStory(userId: number, imgUrl: string): Promise<Story> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new BadGatewayException('Người dùng không tồn tại');

    return await this.storyRepository.create({
      userId,
      img: imgUrl,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
  }

  async getActiveStories(userId: number): Promise<Story[]> {
    return await this.storyRepository.find({
      where: { expiresAt: MoreThan(new Date()), userId },
      order: { createdAt: 'DESC' },
      select: ['id', 'img', 'createdAt', 'expiresAt', 'userId'],
    });
  }

  // Dọn story đã hết hạn (optional)
  async cleanupExpiredStories(): Promise<void> {
    const story = await this.storyRepository.findOne({
      where: { expiresAt: LessThan(new Date()) },
    });
    if (!story) throw new BadGatewayException('Không có story hết hạn');
    await this.storyRepository.delete(story.id);
  }
}
