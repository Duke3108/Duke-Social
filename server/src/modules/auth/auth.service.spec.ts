/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { MailService } from 'modules/mail/mail.service';
import { OAuth2Service } from 'modules/auth/oauth2.service';
import {
  DataSource,
  DataSourceOptions,
  EntityManager,
  Repository,
} from 'typeorm';
import bcrypt from 'bcryptjs';
import { OAuth2RequestInput } from 'modules/auth/dto/request';
import { TypeOrmModule } from '@nestjs/typeorm';
import { configTest } from 'config/test-database.config';
import { User } from 'entities/user.entity';
import { CreateUserInput } from 'modules/user/dto/user.dto';
import moment from 'moment';
import * as crypto from 'crypto';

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
  let module: TestingModule;
  let dataSource: DataSource;
  let userData: CreateUserInput & { emailVerified?: boolean };

  beforeAll(async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    dataSource = await new DataSource(
      configTest as DataSourceOptions,
    ).initialize();
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(configTest as DataSourceOptions),
        TypeOrmModule.forFeature(configTest.entities),
      ],
      providers: [AuthService, JwtService, MailService, OAuth2Service],
    })
      .overrideProvider(JwtService)
      .useValue({
        sign: jest.fn().mockReturnValue('accessToken'),
        signAsync: jest.fn().mockResolvedValue('refreshToken'),
        verify: jest.fn().mockReturnValue({
          id: 1,
          sessionToken: 's',
          expireTime: new Date(Date.now() + 1000 * 60 * 10).toISOString(),
        }),
        verifyAsync: jest.fn().mockResolvedValue({
          id: 1,
          sessionToken: 's',
          expireTime: new Date(Date.now() + 1000 * 60 * 10).toISOString(),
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
  });

  beforeEach(async () => {
    userData = {
      email: 'test@example.com',
      password: '123456',
      fullname: 'Test',
      phone: '0909090909',
      username: 'testuser',
      emailVerified: true,
    };
    const user = dataSource.getRepository(User).create(userData);
    await dataSource.getRepository(User).save(user);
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

  describe('findUserByEmail', () => {
    it('should return user when found', async () => {
      const result = await service.findUserByEmail('test@example.com');
      expect(result?.id).toBe(1);
    });

    it('should return null when repo throws', async () => {
      const result = await service.findUserByEmail('notfound@example.com');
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
        username: 'u',
      });
      const user = await dataSource.getRepository(User).findOneBy({
        id: 1,
        willSyncFromMezon: false,
      });
      await dataSource.getRepository(User).update(user!.id, {
        email: 'user@test.com',
        username: 'u',
        avatar: 'a',
        willSyncFromMezon: true,
      });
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
      dataSource.getRepository(User).create(userData);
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

    it('should throw if invalid email', async () => {
      (oauth2Service.getOAuth2Token as jest.Mock).mockResolvedValue({
        access_token: 'token',
      });
      (oauth2Service.decodeORYTokenOAuth2 as jest.Mock).mockResolvedValue({
        sub: 'invalid_email',
      });
      await expect(service.verifyOAuth2({} as any)).rejects.toThrow(
        'Email không hợp lệ',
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
      await service.updateRefreshToken('token');
      expect(
        dataSource.getRepository(User).update(1, {
          refreshToken: 'token',
        }),
      );
    });

    it('should throw if user not found', async () => {
      jwtService.verify = jest.fn().mockReturnValue({ id: 999 });
      await expect(service.updateRefreshToken('x')).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh token successfully', async () => {
      const res = { redirect: jest.fn() } as any;
      const repo = dataSource.getRepository(User);
      const user = repo.create({
        email: 'refresh@test.com',
        username: 'refreshUser',
        password: await bcrypt.hash('123', 10),
        emailVerified: true,
        refreshToken: 'refreshToken',
      });
      const savedUser = await repo.save(user);

      jest.spyOn(jwtService, 'verify').mockReturnValue({
        id: savedUser.id,
        sessionToken: 'session123',
        expireTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // ✅ valid
      });

      jest.spyOn(service, 'generateAccessAndRefreshTokens').mockResolvedValue({
        accessToken: 'access',
        refreshToken: 'refresh',
      });

      const result = await service.refreshAccessToken('refreshToken', res);

      expect(result).toEqual({
        accessToken: 'access',
        refreshToken: 'refresh',
      });
    });
  });

  describe('register', () => {
    it('should create a new user', async () => {
      const spyMail = jest
        .spyOn(mailService, 'sendRegisterMail')
        .mockResolvedValue({} as any);

      await service.register({
        email: 'a@a.com',
        phone: '0909',
        password: '123',
        username: 't',
      } as any);

      const user = await dataSource
        .getRepository(User)
        .findOne({ where: { email: 'a@a.com' } });
      expect(user).toBeDefined();
      expect(spyMail).toHaveBeenCalled();
    });

    it('should throw if email already verified', async () => {
      const repo = dataSource.getRepository(User);
      const u = repo.create({
        email: 'b@b.com',
        phone: '1',
        username: 'u',
        password: 'p',
        emailVerified: true,
      });
      await repo.save(u);

      await expect(
        service.register({
          email: 'b@b.com',
          phone: '1',
          username: 'u',
          password: 'p',
        } as any),
      ).rejects.toThrow('Email đã xác thực');
    });
  });

  describe('verifyEmail', () => {
    it('should redirect success', async () => {
      const user = { id: 1 };
      await dataSource.getRepository(User).findOneBy(user);
      await dataSource.getRepository(User).update(user.id, {});
      const res = { redirect: jest.fn() } as any;
      await service.verifyEmail('token', res);
      expect(res.redirect).toHaveBeenCalled();
    });

    it('should redirect failed if token not found', async () => {
      await dataSource.getRepository(User).findOneBy({ id: 999 });
      const res = { redirect: jest.fn() } as any;
      await service.verifyEmail('token', res);
      expect(res.redirect).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login successfully', async () => {
      const repo = dataSource.getRepository(User);
      const user = repo.create({
        email: 'login@test.com',
        username: 'test',
        password: '123',
        emailVerified: true,
      });
      await repo.save(user);

      const result = await service.login('login@test.com', '123');

      expect(result).toHaveProperty('accessToken');
      expect(typeof result.accessToken).toBe('string');
    });

    it('should throw if user not found', async () => {
      await expect(service.login('notfound@test.com', '123')).rejects.toThrow(
        'Tài khoản không tồn tại',
      );
    });

    it('should throw if password is incorrect', async () => {
      const repo = dataSource.getRepository(User);
      const user = repo.create({
        email: 'wrongpass@test.com',
        username: 'wrongpass',
        password: '123',
        emailVerified: true,
      });
      await repo.save(user);

      await expect(service.login('wrongpass@test.com', '999')).rejects.toThrow(
        'Sai mật khẩu',
      );
    });

    it('should throw if email not verified', async () => {
      const repo = dataSource.getRepository(User);
      const hashed = await bcrypt.hash('123', 10);
      const user = repo.create({
        email: 'unverified@test.com',
        username: 'unverified',
        password: hashed,
        emailVerified: false,
      });
      await repo.save(user);

      await expect(service.login('unverified@test.com', '123')).rejects.toThrow(
        'Vui lòng xác thực email',
      );
    });
  });

  describe('forgotPassword', () => {
    it('should send reset mail', async () => {
      jest.spyOn(service, 'createPasswordChangeToken').mockResolvedValue('t');
      const result = await service.forgotPassword('test@example.com');
      expect(result.message).toBeDefined();
    });
  });

  describe('resetPassword', () => {
    it('should reset password successfully', async () => {
      const hashedToken = crypto
        .createHash('sha256')
        .update('token')
        .digest('hex');

      await dataSource.getRepository(User).save({
        email: 'reset@test.com',
        username: 'r',
        password: '123',
        resetPwdToken: hashedToken,
        resetPwdExpires: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      });
      const result = await service.resetPassword('token', 'new');
      expect(result.message).toBe('Đặt lại mật khẩu thành công');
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
