import { UserService } from './user.service';

// Mock repository factory
const mockUserRepo = () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  softDelete: jest.fn(),
  getRepository: jest.fn(() => ({
    findOne: jest.fn(),
    restore: jest.fn(),
  })),
});

describe('UserService', () => {
  let service: UserService;
  let userRepository: ReturnType<typeof mockUserRepo>;
  let adminReq;
  let userData;

  beforeEach(() => {
    userRepository = mockUserRepo();
    const mockManager = { getRepository: jest.fn() } as any;
    service = new UserService(mockManager);
    (service as any).userRepository = userRepository;
    jest.clearAllMocks();

    //  Dùng chung cho nhiều test
    adminReq = { user: { id: 1, role: '3108' } };
    userData = {
      email: 'test@example.com',
      password: '123456',
      fullname: 'Test',
      phone: '0909090909',
      username: 'testuser',
    };
  });

  // createUser
  describe('createUser', () => {
    it('should throw if user is not admin', async () => {
      const nonAdminReq = { user: { id: 1, role: '2904' } };
      await expect(service.createUser(userData, nonAdminReq)).rejects.toThrow(
        'Bạn không có quyền thực hiện hành động này',
      );
    });

    it('should throw if email already exists', async () => {
      userRepository.findOne.mockResolvedValue({ id: 1 });
      await expect(service.createUser(userData, adminReq)).rejects.toThrow(
        'Email đã được sử dụng',
      );
    });

    it('should create user if valid', async () => {
      userRepository.findOne.mockResolvedValue(null);
      userRepository.create.mockResolvedValue({ id: 99, ...userData });
      jest.spyOn(service, 'hashPassword').mockResolvedValue('hashedpw');

      const result = await service.createUser(userData, adminReq);

      expect(result).toEqual({ id: 99, ...userData });
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashedpw' }),
      );

      expect(result).toMatchSnapshot();
    });
  });

  // updateProfile
  describe('updateProfile', () => {
    it('should throw if user not found', async () => {
      userRepository.findById.mockResolvedValue(null);
      await expect(service.updateProfile(1, {} as any)).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });

    it('should throw if phone already verified', async () => {
      userRepository.findById.mockResolvedValue({
        id: 1,
        phoneVerified: true,
      });
      await expect(service.updateProfile(1, { phone: '0909' })).rejects.toThrow(
        'Số điện thoại đã xác minh',
      );
    });

    it('should update if valid', async () => {
      userRepository.findById.mockResolvedValue({ id: 1 });
      userRepository.update.mockResolvedValue({ id: 1, fullname: 'Tuoc' });

      const result = await service.updateProfile(1, { fullname: 'Tuoc' });

      expect(userRepository.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ fullname: 'Tuoc' }),
      );
      expect(result).toEqual({ id: 1, fullname: 'Tuoc' });

      expect(result).toMatchSnapshot();
    });
  });

  // blockUser
  describe('blockUser', () => {
    it('should throw if not admin', async () => {
      const req = { user: { id: 1, role: 'user' } };
      await expect(service.blockUser(2, req)).rejects.toThrow(
        'Bạn không có quyền chặn người dùng',
      );
    });

    it('should throw if blocking self', async () => {
      await expect(service.blockUser(1, adminReq)).rejects.toThrow(
        'Bạn không thể chặn chính mình',
      );
    });

    it('should throw if blocking another admin', async () => {
      const mockFindOne = jest.fn().mockResolvedValue({ id: 2, role: '3108' });
      userRepository.getRepository.mockReturnValue({
        findOne: mockFindOne,
        restore: jest.fn(),
      });

      await expect(service.blockUser(2, adminReq)).rejects.toThrow(
        'Bạn không thể chặn admin khác',
      );
    });

    it('should throw if already locked', async () => {
      const mockFindOne = jest
        .fn()
        .mockResolvedValue({ id: 2, role: 'user', deletedAt: new Date() });
      userRepository.getRepository.mockReturnValue({
        findOne: mockFindOne,
        restore: jest.fn(),
      });

      await expect(service.blockUser(2, adminReq)).rejects.toThrow(
        'Tài khoản đã bị khóa',
      );
    });

    it('should soft delete user successfully', async () => {
      const mockFindOne = jest.fn().mockResolvedValue({ id: 2, role: 'user' });
      const mockSoftDelete = jest.fn();
      userRepository.getRepository.mockReturnValue({
        findOne: mockFindOne,
        restore: jest.fn(),
      });
      userRepository.softDelete = mockSoftDelete;

      const result = await service.blockUser(2, adminReq);

      expect(mockSoftDelete).toHaveBeenCalledWith(
        2,
        expect.stringContaining('Tài khoản không tồn tại'),
      );
      expect(result).toEqual({ message: 'Đã khóa tài khoản' });
      expect(result).toMatchSnapshot();
    });
  });

  // activateUser
  describe('activateUser', () => {
    it('should throw if user not found', async () => {
      userRepository.getRepository.mockReturnValue({
        findOne: jest.fn().mockResolvedValue(null),
        restore: jest.fn(),
      });

      await expect(service.activateUser(1)).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });

    it('should restore user successfully', async () => {
      const mockRestore = jest.fn();
      userRepository.getRepository.mockReturnValue({
        findOne: jest.fn().mockResolvedValue({ id: 1 }),
        restore: mockRestore,
      });

      const result = await service.activateUser(1);

      expect(result).toEqual({ message: 'Đã mở khóa tài khoản' });
      expect(mockRestore).toHaveBeenCalledWith(1);
      expect(result).toMatchSnapshot();
    });
  });
});
