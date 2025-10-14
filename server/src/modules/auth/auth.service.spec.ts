import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { MailService } from 'modules/mail/mail.service';
import { OAuth2Service } from 'modules/auth/oauth2.service';
import { EntityManager } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { OAuth2RequestInput } from 'modules/auth/dto/request';

jest.mock('bcryptjs');
jest.mock('moment', () => {
  const actualMoment = jest.requireActual('moment');
  return (...args: any[]) => actualMoment(...args);
});
jest.mock('crypto', () => {
  const actualCrypto = jest.requireActual('crypto');
  return {
    ...actualCrypto,
    randomBytes: jest.fn(() => Buffer.from('12345')),
  };
});

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let mailService: MailService;
  let oauth2Service: OAuth2Service;
  let userRepository: any;
  let mockManager: any;

  beforeEach(async () => {
    // Mock repository functions
    userRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
    };

    // Mock EntityManager
    mockManager = {
      getRepository: jest.fn().mockReturnValue(userRepository),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        JwtService,
        MailService,
        OAuth2Service,
        { provide: EntityManager, useValue: mockManager },
      ],
    })
      .overrideProvider(JwtService)
      .useValue({
        sign: jest.fn().mockReturnValue('accessToken'),
        signAsync: jest.fn().mockResolvedValue('refreshToken'),
        verify: jest.fn().mockReturnValue({
          id: 1,
          sessionToken: 's',
          expireTime: new Date(Date.now() + 60_000), // còn hạn
        }),
      })
      .overrideProvider(MailService)
      .useValue({
        sendRegisterMail: jest.fn(),
        sendResetPasswordMail: jest.fn(),
      })
      .overrideProvider(OAuth2Service)
      .useValue({
        getOAuth2Token: jest.fn(),
        decodeORYTokenOAuth2: jest.fn(),
      })
      .compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
    mailService = module.get<MailService>(MailService);
    oauth2Service = module.get<OAuth2Service>(OAuth2Service);

    // Override internal repository (used by GenericRepository)
    (service as any).userRepository = userRepository;
  });

  describe('findUserByEmail', () => {
    it('should return user when found', async () => {
      userRepository.findOne.mockResolvedValue({ id: 1 });
      const result = await service.findUserByEmail('test@test.com');
      expect(result).toEqual({ id: 1 });
    });

    it('should return null when repo throws', async () => {
      userRepository.findOne.mockRejectedValue(new Error());
      const result = await service.findUserByEmail('test@test.com');
      expect(result).toBeNull();
    });
  });

  describe('verifyOAuth2', () => {
    it('should login existing user', async () => {
      (oauth2Service.getOAuth2Token as jest.Mock).mockResolvedValue({
        access_token: 'token',
      });
      (oauth2Service.decodeORYTokenOAuth2 as jest.Mock).mockResolvedValue({
        sub: 'user@test.com',
        email: 'user@test.com',
        avatar: 'a',
      });
      userRepository.findOne.mockResolvedValue({
        id: 1,
        willSyncFromMezon: false,
      });
      userRepository.update.mockResolvedValue({});
      jest
        .spyOn(service, 'generateAccessAndRefreshTokens')
        .mockResolvedValue({ accessToken: 'a', refreshToken: 'b' });

      const result = await service.verifyOAuth2({
        code: 'abc',
      } as OAuth2RequestInput);
      expect(result).toEqual({ accessToken: 'a', refreshToken: 'b' });
    });

    it('should create new user if not found', async () => {
      (oauth2Service.getOAuth2Token as jest.Mock).mockResolvedValue({
        access_token: 'token',
      });
      (oauth2Service.decodeORYTokenOAuth2 as jest.Mock).mockResolvedValue({
        sub: 'new@test.com',
        email: 'new@test.com',
      });
      userRepository.findOne.mockResolvedValue(null);
      userRepository.create.mockResolvedValue({ id: 2 });
      jest.spyOn(service, 'generateAccessAndRefreshTokens').mockResolvedValue({
        accessToken: 'accessToken',
        refreshToken: 'refreshToken',
      });

      const result = await service.verifyOAuth2({
        code: 'x',
        scope: 'openId',
      });
      expect(result).toEqual({
        accessToken: 'accessToken',
        refreshToken: 'refreshToken',
      });
    });

    it('should throw BadRequestException if invalid email', async () => {
      (oauth2Service.getOAuth2Token as jest.Mock).mockResolvedValue({
        access_token: 'token',
      });
      (oauth2Service.decodeORYTokenOAuth2 as jest.Mock).mockResolvedValue({
        sub: 'invalid_email',
      });
      await expect(service.verifyOAuth2({} as any)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('generateAccessAndRefreshTokens', () => {
    it('should return tokens', async () => {
      const user = { id: 1 };
      const result = await service.generateAccessAndRefreshTokens(user as any);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });
  });

  describe('updateRefreshToken', () => {
    it('should update refresh token if user exists', async () => {
      jwtService.verify = jest.fn().mockReturnValue({ id: 1 });
      userRepository.findById.mockResolvedValue({ id: 1 });
      userRepository.update.mockResolvedValue({});
      await service.updateRefreshToken('token');
      expect(userRepository.update).toHaveBeenCalledWith(1, {
        refreshToken: 'token',
      });
    });

    it('should throw if user not found', async () => {
      jwtService.verify = jest.fn().mockReturnValue({ id: 1 });
      userRepository.findById.mockResolvedValue(null);
      await expect(service.updateRefreshToken('x')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh token successfully', async () => {
      const res = { redirect: jest.fn() } as any;
      userRepository.findById.mockResolvedValue({ id: 1 });
      jest
        .spyOn(service, 'generateAccessAndRefreshTokens')
        .mockResolvedValue({ accessToken: 'access', refreshToken: 'refresh' });
      const result = await service.refreshAccessToken('refreshToken', res);
      expect(result).toEqual({
        accessToken: 'access',
        refreshToken: 'refresh',
      });
    });

    it('should throw if user not found', async () => {
      const res = { redirect: jest.fn() } as any;
      userRepository.findById.mockResolvedValue(null);
      await expect(service.refreshAccessToken('token', res)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('register', () => {
    it('should create new user', async () => {
      userRepository.findOne.mockResolvedValue(null);
      userRepository.create.mockResolvedValue({});
      jest.spyOn(service, 'hashPassword').mockResolvedValue('hashed');

      const spyMail = jest
        .spyOn(mailService, 'sendRegisterMail')
        .mockResolvedValue({} as any);

      await service.register({
        email: 'a@a.com',
        phone: '0909',
        password: '123',
        username: 't',
      } as any);

      expect(spyMail).toHaveBeenCalled();
    });

    it('should throw if email verified', async () => {
      userRepository.findOne.mockResolvedValue({ emailVerified: true });
      await expect(
        service.register({
          email: 'a@a.com',
          phone: '1',
          username: 'u',
          password: 'p',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('verifyEmail', () => {
    it('should redirect success', async () => {
      const user = { id: 1 };
      userRepository.findOne.mockResolvedValue(user);
      userRepository.update.mockResolvedValue({});
      const res = { redirect: jest.fn() } as any;
      await service.verifyEmail('token', res);
      expect(res.redirect).toHaveBeenCalled();
    });

    it('should redirect failed if token not found', async () => {
      userRepository.findOne.mockResolvedValue(null);
      const res = { redirect: jest.fn() } as any;
      await service.verifyEmail('token', res);
      expect(res.redirect).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login successfully', async () => {
      const user = { id: 1, emailVerified: true, password: '123' };
      userRepository.findOne.mockResolvedValue(user);
      jest
        .spyOn(service, 'generateAccessAndRefreshTokens')
        .mockResolvedValue({ accessToken: 'a', refreshToken: 'b' });
      const result = await service.login('a@a.com', '123');
      expect(result).toHaveProperty('accessToken');
    });

    it('should throw if user not found', async () => {
      userRepository.findOne.mockResolvedValue(null);
      await expect(service.login('a', 'b')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('forgotPassword', () => {
    it('should send reset mail', async () => {
      userRepository.findOne.mockResolvedValue({ id: 1, emailVerified: true });
      jest.spyOn(service, 'createPasswordChangeToken').mockResolvedValue('t');
      const result = await service.forgotPassword('a@a.com');
      expect(result.message).toBeDefined();
    });
  });

  describe('resetPassword', () => {
    it('should reset password successfully', async () => {
      const user = { id: 1, resetPwdExpires: new Date(Date.now() + 1000) };
      userRepository.findOne.mockResolvedValue(user);
      userRepository.update.mockResolvedValue({});
      jest.spyOn(service, 'hashPassword').mockResolvedValue('h');
      const result = await service.resetPassword('token', 'new');
      expect(result.message).toBe('Đặt lại mật khẩu thành công');
    });

    it('should throw if token expired', async () => {
      const user = { id: 1, resetPwdExpires: new Date(Date.now() - 1000) };
      userRepository.findOne.mockResolvedValue(user);
      await expect(service.resetPassword('t', 'n')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('hashPassword', () => {
    it('should hash password', async () => {
      (bcrypt.genSalt as jest.Mock).mockResolvedValue('salt');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
      const result = await service.hashPassword('pass');
      expect(result).toBe('hashed');
    });
  });
});
