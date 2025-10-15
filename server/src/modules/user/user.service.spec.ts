import { UserService } from './user.service';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from 'entities/user.entity';
import { CreateUserInput } from 'modules/user/dto/user.dto';
import { TypeOrmModule } from '@nestjs/typeorm';
import { configTest } from 'config/test-database.config';

describe('UserService', () => {
  let service: UserService;
  let adminReq;
  let userData: CreateUserInput;
  let module: TestingModule;
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await new DataSource(
      configTest as DataSourceOptions,
    ).initialize();
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(configTest as DataSourceOptions),
        TypeOrmModule.forFeature(configTest.entities),
      ],
      providers: [UserService],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  beforeEach(() => {
    adminReq = { user: { id: 10, role: '3108' } };
    userData = {
      email: 'test@example.com',
      password: '123456',
      fullname: 'Test',
      phone: '0909090909',
      username: 'testuser',
    };
  });

  afterEach(async () => {
    const entities = dataSource.entityMetadatas;
    for (const entity of entities) {
      const repository = dataSource.getRepository(entity.name);
      await repository.query(
        `TRUNCATE "${entity.tableName}" RESTART IDENTITY CASCADE;`,
      );
    }
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  // CREATE USER
  describe('createUser', () => {
    it('should throw if user is not admin', async () => {
      const nonAdminReq = { user: { id: 2, role: '2904' } };
      await expect(service.createUser(userData, nonAdminReq)).rejects.toThrow(
        'Bạn không có quyền thực hiện hành động này',
      );
    });

    it('should throw if email already exists', async () => {
      const repo = dataSource.getRepository(User);
      const existing = repo.create(userData);
      await repo.save(existing);

      await expect(service.createUser(userData, adminReq)).rejects.toThrow(
        'Email đã được sử dụng',
      );
    });

    it('should create user if valid', async () => {
      const result = await service.createUser(userData, adminReq);
      expect(result).toHaveProperty('id');
      expect(result.email).toBe(userData.email);

      const saved = await dataSource
        .getRepository(User)
        .findOneBy({ email: userData.email });
      expect(saved).toBeDefined();
      expect(saved?.fullname).toBe('Test');
    });
  });

  // UPDATE PROFILE
  describe('updateProfile', () => {
    it('should throw if user not found', async () => {
      await expect(service.updateProfile(9999, {} as any)).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });

    it('should throw if phone already verified', async () => {
      const repo = dataSource.getRepository(User);
      const user = repo.create({ ...userData, phoneVerified: true });
      const savedUser = await repo.save(user);

      await expect(
        service.updateProfile(savedUser.id, { phone: '0909000000' }),
      ).rejects.toThrow('Số điện thoại đã xác minh');
    });

    it('should update if valid', async () => {
      const repo = dataSource.getRepository(User);
      const u = await repo.save(repo.create(userData));

      await service.updateProfile(u.id, {
        fullname: 'Tuoc Update',
      });

      const updated = await repo.findOneBy({ id: u.id });
      expect(updated?.fullname).toBe('Tuoc Update');
    });
  });

  // BLOCK USER
  describe('blockUser', () => {
    it('should throw if not admin', async () => {
      const req = { user: { id: 3, role: '2904' } };
      await expect(service.blockUser(2, req)).rejects.toThrow(
        'Bạn không có quyền chặn người dùng',
      );
    });

    it('should throw if blocking self', async () => {
      const adminReq = { user: { id: 1, role: '3108' } };

      await expect(
        service.blockUser(adminReq.user.id, adminReq),
      ).rejects.toThrow('Bạn không thể chặn chính mình');
    });

    it('should throw if blocking another admin', async () => {
      const repo = dataSource.getRepository(User);

      const admin2 = await repo.save(
        repo.create({
          email: 'admin2@example.com',
          password: '123456',
          fullname: 'Admin 2',
          username: 'admin2',
          role: '3108',
        }),
      );
      expect(admin2.id).not.toBe(adminReq.user.id);

      await expect(service.blockUser(admin2.id, adminReq)).rejects.toThrow(
        'Bạn không thể chặn admin khác',
      );
    });

    it('should soft delete user successfully', async () => {
      const repo = dataSource.getRepository(User);
      const normalUser = await repo.save(
        repo.create({ ...userData, email: 'block@example.com' }),
      );

      const result = await service.blockUser(normalUser.id, adminReq);

      const reloaded = await repo.findOne({
        where: { id: normalUser.id },
        withDeleted: true,
      });

      expect(reloaded?.deletedAt).toBeDefined();
      expect(result).toEqual({ message: 'Đã khóa tài khoản' });
    });
  });

  // ACTIVATE USER
  describe('activateUser', () => {
    it('should throw if user not found', async () => {
      await expect(service.activateUser(999)).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });

    it('should restore user successfully', async () => {
      const repo = dataSource.getRepository(User);
      const user = await repo.save(
        repo.create({ ...userData, email: 'restore@example.com' }),
      );

      // soft delete user first
      await repo.softDelete(user.id);

      const result = await service.activateUser(user.id);

      const restored = await repo.findOneBy({ id: user.id });
      expect(restored).toBeDefined();
      expect(restored?.deletedAt).toBeNull();

      expect(result).toEqual({ message: 'Đã mở khóa tài khoản' });
    });
  });
});
