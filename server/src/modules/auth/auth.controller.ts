import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  UseGuards,
  Request,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalGuard } from 'modules/auth/guards/local.guard';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import {
  LoginDto,
  ResetPasswordDto,
  VerifyPhone,
} from 'modules/auth/dto/login.dto';
import config from 'config/env.config';
import { OAuth2Request } from 'modules/auth/dto/request';
import z from 'zod';
import { ZodValidationPipe } from 'common/decorators/zodValidationPipe';
import { RegisterSchema } from 'common/schema/register.schema';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  //oauth2 test
  @Get('redirect')
  redirect() {
    const OAUTH2_API_URL = config().OAUTH2_API_URL || '';
    const CLIENT_ID = config().OAUTH2_CLIENT_ID;
    const REDIRECT_URI = config().OAUTH2_REDIRECT_URI || '';
    const STATE = Math.random().toString(36).substring(2, 15);
    const scope = 'openid';

    const authUrl = `${OAUTH2_API_URL}/oauth2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(scope)}&state=${STATE}`;
    return authUrl;
  }

  @Post('verify-oauth2')
  @ApiBody({ type: OAuth2Request })
  async verifyOAuth2(@Body() body: OAuth2Request) {
    return await this.authService.verifyOAuth2(body);
  }

  @Post('updateRefreshToken')
  async updateRefreshToken(@Body() body: { refreshToken: string }) {
    return await this.authService.updateRefreshToken(body.refreshToken);
  }

  @Post('refreshAccessToken')
  async refreshAccessToken(@Body() body: { refreshToken: string }, @Res() res) {
    return await this.authService.refreshAccessToken(body.refreshToken, res);
  }

  @Post('getUserInfo')
  async getUserInfo(@Body() body: { refreshToken: string }) {
    return await this.authService.getProfileFromToken(body.refreshToken);
  }

  //basic auth
  @ApiOperation({ summary: 'Đăng ký tài khoản' })
  @Post('/register')
  async register(
    @Body(new ZodValidationPipe(RegisterSchema))
    createAuthDto: z.infer<typeof RegisterSchema>,
  ) {
    return await this.authService.register(createAuthDto);
  }

  @ApiOperation({ summary: 'Xác thực email' })
  @Get('/verify-email/:token')
  async verifyEmail(@Param('token') token: string, @Res() res) {
    return await this.authService.verifyEmail(token, res);
  }

  @ApiOperation({ summary: 'Đăng nhập' })
  @ApiBody({ type: LoginDto })
  @Post('/login')
  @UseGuards(LocalGuard)
  async login(@Request() req) {
    return await this.authService.login(req.user.email, req.user.password);
  }

  @ApiOperation({ summary: 'Làm mới token' })
  @ApiBody({ schema: { properties: { refreshToken: { type: 'string' } } } })
  @Post('/refresh-token')
  async refreshToken(@Body() { refreshToken }: { refreshToken: string }) {
    return await this.authService.refreshToken(refreshToken);
  }

  @ApiOperation({ summary: 'Quên mật khẩu' })
  @ApiBody({ schema: { properties: { email: { type: 'string' } } } })
  @Post('/forgot-password')
  async forgotPassword(@Body() { email }: { email: string }) {
    return await this.authService.forgotPassword(email);
  }

  @ApiOperation({ summary: 'Đặt lại mật khẩu' })
  @ApiBody({ type: ResetPasswordDto })
  @Post('/reset-password')
  async resetPassword(
    @Body() { newPassword, token }: { newPassword: string; token: string },
  ) {
    return await this.authService.resetPassword(token, newPassword);
  }

  @ApiOperation({ summary: 'Gửi mã OTP đến số điện thoại' })
  @ApiBody({ schema: { properties: { phone: { type: 'string' } } } })
  @Post('/send-otp')
  async sendOtp(@Body() { phone }: { phone: string }) {
    return await this.authService.sendOtpToPhone(phone);
  }

  @ApiOperation({ summary: 'Xác thực mã OTP' })
  @ApiBody({ type: VerifyPhone })
  @Post('/verify-otp')
  async verifyOtp(@Body() { phone, otp }: { phone: string; otp: string }) {
    return await this.authService.verifyOtp(phone, otp);
  }
}
