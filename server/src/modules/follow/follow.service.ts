import { BadRequestException, Injectable } from '@nestjs/common';
import { FollowRequest } from 'entities/follow_request.entity';
import { Follower } from 'entities/folower.entity';
import { User } from 'entities/user.entity';
import { GenericRepository } from 'repositories/genericRepository';
import { EntityManager } from 'typeorm';

@Injectable()
export class FollowService {
  private readonly userRepository: GenericRepository<User>;
  private readonly followerRepository: GenericRepository<Follower>;
  private readonly followRequestRepository: GenericRepository<FollowRequest>;

  constructor(manager: EntityManager) {
    this.userRepository = new GenericRepository(User, manager);
    this.followerRepository = new GenericRepository(Follower, manager);
    this.followRequestRepository = new GenericRepository(
      FollowRequest,
      manager,
    );
  }

  /** Gửi yêu cầu follow */
  async sendFollowRequest(senderId: number, receiverId: number) {
    if (senderId === receiverId) {
      throw new BadRequestException('Không thể gửi yêu cầu follow chính mình.');
    }

    // Kiểm tra người dùng tồn tại
    const receiver = await this.userRepository.findById(receiverId);
    if (!receiver) throw new BadRequestException('Người dùng không tồn tại.');

    // Kiểm tra đã follow chưa
    const alreadyFollow = await this.followerRepository.findOne({
      where: {
        followerId: senderId,
        followingId: receiverId,
      },
    });
    if (alreadyFollow)
      throw new BadRequestException('Bạn đã follow người này.');

    // Kiểm tra đã gửi yêu cầu chưa
    const existingRequest = await this.followRequestRepository.findOne({
      where: {
        senderId: senderId,
        receiverId: receiverId,
      },
    });
    if (existingRequest)
      throw new BadRequestException('Đã gửi yêu cầu follow rồi.');

    // Tạo yêu cầu mới
    const followRequest = await this.followRequestRepository.create({
      senderId: senderId,
      receiverId: receiverId,
    });

    return { message: 'Đã gửi yêu cầu follow.', followRequest };
  }

  /** Người nhận chấp nhận yêu cầu */
  async acceptFollowRequest(receiverId: number, senderId: number) {
    const request = await this.followRequestRepository.findOne({
      where: {
        senderId: senderId,
        receiverId: receiverId,
      },
    });
    if (!request)
      throw new BadRequestException('Không tìm thấy yêu cầu follow.');

    // Tạo quan hệ follower
    const follow = await this.followerRepository.create({
      followerId: senderId,
      followingId: receiverId,
    });

    // Xóa request sau khi accept
    await this.followRequestRepository.delete(request.id);

    return { message: 'Đã chấp nhận yêu cầu follow.', follow };
  }

  /** Người nhận từ chối yêu cầu */
  async rejectFollowRequest(receiverId: number, senderId: number) {
    const request = await this.followRequestRepository.findOne({
      where: {
        senderId: senderId,
        receiverId: receiverId,
      },
    });
    if (!request)
      throw new BadRequestException('Không tìm thấy yêu cầu follow.');

    await this.followRequestRepository.delete(request.id);
    return { message: 'Đã từ chối yêu cầu follow.' };
  }

  /** Lấy danh sách request mà mình nhận được */
  async getReceivedRequests(userId: number) {
    return this.followRequestRepository.find({
      where: { receiverId: userId },
      relations: ['sender'],
    });
  }

  /** Lấy danh sách request mà mình đã gửi */
  async getSentRequests(userId: number) {
    return this.followRequestRepository.find({
      where: { senderId: userId },
      relations: ['receiver'],
    });
  }
}
