import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { GenericRepository } from 'repositories/genericRepository';
import brcypt from 'bcryptjs';
import crypto from 'crypto';
import { generateAccessToken, generateRefreshToken } from 'utils/jwt';
import makeToken from 'uniqid';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { JwtService } from '@nestjs/jwt';
import otpGenerator from 'otp-generator';
import twilio from 'twilio';
import { MailService } from 'modules/mail/mail.service';
import { User } from 'entities/user.entity';
import Helper from 'utils/helper';
import moment from 'moment';
import { Response } from 'express';
import { OAuth2Service } from 'modules/auth/oauth2.service';
import { OAuth2Request } from 'modules/auth/dto/request';
import {
  OAuth2TokenResponse,
  OAuth2UserInfoResponse,
} from 'common/types/OAuth2.types';
import { isEmail } from 'class-validator';
import config from 'config/env.config';
import z from 'zod';
import { RegisterSchema } from 'common/schema/register.schema';

@Injectable()
export class AuthService {
  private readonly userRepository: GenericRepository<User>;
  constructor(
    manager: EntityManager,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly oauth2Service: OAuth2Service,
  ) {
    this.userRepository = new GenericRepository(User, manager);
  }

  //OAuth2 test
  async findUserByEmail(email: string): Promise<User | null> {
    try {
      const user = await this.userRepository.findOne({
        where: {
          email: email,
        },
        withDeleted: false,
      });
      return user;
    } catch {
      return null;
    }
  }

  async verifyOAuth2(payload: OAuth2Request) {
    try {
      const data: OAuth2TokenResponse =
        await this.oauth2Service.getOAuth2Token(payload);

      const oryInfo: OAuth2UserInfoResponse =
        await this.oauth2Service.decodeORYTokenOAuth2(data.access_token);
      console.log(oryInfo);

      if (!isEmail(oryInfo.email || oryInfo.sub)) {
        throw new BadRequestException('Email không hợp lệ');
      }

      const user = await this.findUserByEmail(oryInfo.sub);

      if (!user) {
        const newUser = await this.userRepository.create({
          email: oryInfo.email,
          username:
            oryInfo.display_name ||
            oryInfo.username ||
            oryInfo.sub.split('@')[0],
          avatar: oryInfo.avatar,
          emailVerified: true,
          willSyncFromMezon: true,
        });
        const tokens = await this.generateAccessAndRefreshTokens(newUser);
        return tokens;
      }
      if (!user.willSyncFromMezon) {
        await this.userRepository.update(user.id, {
          username:
            oryInfo.display_name ||
            oryInfo.username ||
            oryInfo.sub.split('@')[0],
          avatar: oryInfo.avatar,
          willSyncFromMezon: true,
        });
      }
      const tokens = await this.generateAccessAndRefreshTokens(user);
      return tokens;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException();
    }
  }

  async generateAccessAndRefreshTokens(
    user: User,
    providedSessionToken?: string,
  ) {
    const { id } = user;
    const { JWT_ACCESS_TOKEN: jwtSecret, JWT_REFRESH_TOKEN: refreshSecret } =
      config();

    const sessionToken =
      providedSessionToken ?? crypto.randomBytes(5).toString('hex');

    const expireTime = moment().add(60, 'minutes').toDate();
    const refreshTokenExpireTime = moment().add(10080, 'minutes').toDate();

    const accessToken = this.jwtService.sign(
      { id, sessionToken, expireTime },
      {
        secret: jwtSecret,
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { id, sessionToken, expireTime: refreshTokenExpireTime },
      {
        secret: refreshSecret,
      },
    );
    return { accessToken, refreshToken };
  }

  async updateRefreshToken(refreshToken: string) {
    const payload: JwtPayload = this.jwtService.verify(refreshToken, {
      secret: config().JWT_REFRESH_TOKEN,
    });

    const { id } = payload;

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new BadRequestException('Tài khoản không tồn tại');
    }
    return await this.userRepository.update(id, { refreshToken });
  }

  async refreshAccessToken(refreshToken: string, res: Response) {
    const payload: JwtPayload = this.jwtService.verify(refreshToken, {
      secret: config().JWT_REFRESH_TOKEN,
    });

    const { sessionToken, id, expireTime } = payload;

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new BadRequestException('Tài khoản không tồn tại');
    }

    const now = moment();
    const expireDate = moment(expireTime);

    if (!expireTime || !expireDate.isValid() || now.isAfter(expireDate)) {
      res.redirect(
        `${process.env.URL_CLIENT}/sign-in?message=Token đã hết hạn`,
      );
      throw new BadRequestException('Token đã hết hạn');
    }

    const tokens = await this.generateAccessAndRefreshTokens(
      user,
      sessionToken,
    );

    return tokens;
  }

  async getProfileFromToken(refreshToken: string) {
    const payload: JwtPayload = this.jwtService.verify(refreshToken, {
      secret: config().JWT_REFRESH_TOKEN,
    });

    const { id } = payload;

    const user = await this.userRepository.findById(id, [
      'email',
      'fullname',
      'phone',
      'username',
      'avatar',
      'id',
      'location',
      'bio',
      'school',
      'company',
      'social',
      'birthday',
      'emailVerified',
      'phoneVerified',
      'willSyncFromMezon',
      'createdAt',
    ]);

    return { message: 'Lấy thông tin người dùng thành công', user };
  }

  //basic auth
  private formatPhoneNumber(phone: string): string {
    if (phone.startsWith('0')) {
      return '+84' + phone.substring(1);
    }
    return phone;
  }

  private static isCorrectPassword(
    inputPassword: string,
    hashedPassword: string,
  ): boolean {
    return !!brcypt.compareSync(inputPassword, hashedPassword);
  }

  async hashPassword(password: string) {
    const salt = await brcypt.genSalt(10);
    const hashPassword = await brcypt.hash(password, salt);
    return hashPassword;
  }

  async createPasswordChangeToken(userId: number) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    const passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await this.userRepository.update(userId, {
      resetPwdToken: passwordResetToken,
      resetPwdExpires: passwordResetExpires,
    });
    return resetToken;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) return null;
    if (!AuthService.isCorrectPassword(password, user.password)) return null;
    return user;
  }

  async register(userData: z.infer<typeof RegisterSchema>) {
    const token = makeToken();
    const user = await this.userRepository.findOne({
      where: [
        { email: userData.email },
        { phone: userData.phone, phoneVerified: true },
      ],
    });
    if (user) {
      if (user.emailVerified) {
        throw new BadRequestException('Email đã xác thực');
      } else if (
        user.email !== userData.email &&
        user.phone === userData.phone &&
        user.phoneVerified
      ) {
        throw new BadRequestException('Số điện thoại đã tồn tại');
      } else if (!user.emailVerified) {
        throw new BadRequestException(
          'Vui lòng kiểm tra email của bạn để xác thực tài khoản',
        );
      }
    }

    await this.userRepository.create({
      ...userData,
      avatar: Helper.generateDefaultAvatar(userData.username),
      password: await this.hashPassword(userData.password),
      registerToken: token,
      registerExpires: new Date(Date.now() + 15 * 60 * 1000),
    });
    await this.mailService.sendRegisterMail(userData.email, token);
    return {
      message: 'Vui lòng kiểm tra email của bạn',
    };
  }

  async verifyEmail(token: string, res: Response) {
    const user = await this.userRepository.findOne({
      where: {
        registerToken: token,
      },
    });
    if (!user)
      return res.redirect(
        `${process.env.URL_CLIENT}/register/failed?message=Token không hợp lệ`,
      );
    if (user.registerExpires && user.registerExpires < new Date()) {
      await this.userRepository.delete(user.id);
      return res.redirect(
        `${process.env.URL_CLIENT}/register/failed?message=Token đã hết hạn`,
      );
    }
    await this.userRepository.update(user.id, {
      emailVerified: true,
      registerToken: null,
      registerExpires: null,
    });
    return res.redirect(
      `${process.env.URL_CLIENT}/register/success?message=Vui lòng đăng nhập`,
    );
  }

  async login(email: string, password: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) throw new BadRequestException('Tài khoản không tồn tại');
    if (!user.emailVerified)
      throw new BadRequestException('Vui lòng xác thực email');
    if (password !== user.password)
      throw new BadRequestException('Sai mật khẩu');
    const newRefreshToken = generateRefreshToken(user.id);
    await this.userRepository.update(user.id, {
      refreshToken: newRefreshToken,
    });
    const tokenPayload = { id: user.id, role: user.role };
    const accessToken = await this.jwtService.signAsync(tokenPayload);
    return { message: 'Đăng nhập thành công', accessToken };
  }

  async refreshToken(refreshToken: string) {
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_KEY as string,
    ) as { id: number };
    const user = await this.userRepository.findOne({
      where: {
        id: decoded.id,
      },
    });
    if (!user) throw new BadRequestException('Token không hợp lệ');
    const newAccessToken = generateAccessToken(decoded.id, user.role);
    return { message: 'Làm mới token thành công', accessToken: newAccessToken };
  }

  async forgotPassword(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) throw new BadRequestException('Tài khoản không tồn tại');
    if (!user.emailVerified)
      throw new BadRequestException('Vui lòng xác thực email');
    const token = await this.createPasswordChangeToken(user.id);
    await this.mailService.sendResetPasswordMail(email, token);
    return { message: 'Vui lòng kiểm tra email của bạn' };
  }

  async resetPassword(token: string, newPassword: string) {
    const passwordResetToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    const user = await this.userRepository.findOne({
      where: {
        resetPwdToken: passwordResetToken,
      },
    });
    if (!user) throw new BadRequestException('Token không hợp lệ');
    if (user.resetPwdExpires && user.resetPwdExpires < new Date()) {
      await this.userRepository.update(user.id, {
        resetPwdToken: null,
        resetPwdExpires: null,
      });
      throw new BadRequestException('Token đã hết hạn');
    }

    await this.userRepository.update(user.id, {
      password: await this.hashPassword(newPassword),
      resetPwdToken: null,
      resetPwdExpires: null,
      passwordChangedAt: new Date(),
    });

    return { message: 'Đặt lại mật khẩu thành công' };
  }

  async sendOtpToPhone(phone: string) {
    const user = await this.userRepository.findOne({ where: { phone } });
    if (!user) throw new BadRequestException('Tài khoản không tồn tại');

    const otp = otpGenerator.generate(6, {
      upperCaseAlphabets: false,
      specialChars: false,
      lowerCaseAlphabets: false,
    });
    await this.userRepository.update(user.id, {
      otp,
      otpExpires: new Date(Date.now() + 10 * 60 * 1000),
    });
    await this.sendSms(phone, `Mã OTP của bạn là: ${otp}`);
    return { message: 'Đã gửi mã OTP đến số điện thoại của bạn' };
  }

  async sendSms(phone: string, body: string) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_PHONE_NUMBER;
    const to = this.formatPhoneNumber(phone);
    const client = twilio(accountSid, authToken);
    await client.messages.create({
      body,
      from,
      to,
    });
  }

  async verifyOtp(phone: string, otp: string) {
    const user = await this.userRepository.findOne({ where: { phone } });
    if (!user) throw new BadRequestException('Tài khoản không tồn tại');
    if (user.otp !== otp) throw new BadRequestException('Mã OTP không hợp lệ');
    if (user.otpExpires && user.otpExpires < new Date()) {
      await this.userRepository.update(user.id, {
        otp: null,
        otpExpires: null,
      });
      throw new BadRequestException('Mã OTP đã hết hạn');
    }
    await this.userRepository.update(user.id, {
      otp: null,
      otpExpires: null,
      phoneVerified: true,
    });
    return { message: 'Xác thực thành công' };
  }
}
