import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  UseGuards,
  Request,
  Response,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalGuard } from 'modules/auth/guards/local.guard';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import {
  LoginDto,
  type LoginDtoInput,
  RegisterDto,
  type RegisterInput,
  ResetPasswordDto,
  type ResetPasswordInput,
  VerifyPhoneDto,
  type VerifyPhoneInput,
} from 'modules/auth/dto/login.dto';
import config from 'config/env.config';
import { ZodValidationPipe } from 'common/decorators/zodValidationPipe';
import {
  OAuth2RequestDto,
  type OAuth2RequestInput,
} from 'modules/auth/dto/request';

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
  async verifyOAuth2(
    @Body(new ZodValidationPipe(OAuth2RequestDto)) body: OAuth2RequestInput,
  ) {
    return await this.authService.verifyOAuth2(body);
  }

  @Post('updateRefreshToken')
  async updateRefreshToken(@Body() body: { refreshToken: string }) {
    return await this.authService.updateRefreshToken(body.refreshToken);
  }

  @Post('refreshAccessToken')
  async refreshAccessToken(
    @Body() body: { refreshToken: string },
    @Response() res,
  ) {
    return await this.authService.refreshAccessToken(body.refreshToken, res);
  }

  @Post('getUserInfo')
  async getUserInfo(@Body() body: { token: string }) {
    return await this.authService.getProfileFromToken(body.token);
  }

  //basic auth
  @ApiOperation({ summary: 'Đăng ký tài khoản' })
  @Post('/register')
  async register(
    @Body(new ZodValidationPipe(RegisterDto))
    createAuthDto: RegisterInput,
  ) {
    return await this.authService.register(createAuthDto);
  }

  @ApiOperation({ summary: 'Xác thực email' })
  @Get('/verify-email/:token')
  async verifyEmail(@Param('token') token: string, @Response() res) {
    return await this.authService.verifyEmail(token, res);
  }

  @ApiOperation({ summary: 'Đăng nhập' })
  @Post('/login')
  @UseGuards(LocalGuard)
  async login(
    @Request() req,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    @Body(new ZodValidationPipe(LoginDto)) loginDto: LoginDtoInput,
  ) {
    return await this.authService.login(req.user.email, req.user.password);
  }

  @ApiOperation({ summary: 'Quên mật khẩu' })
  @ApiBody({ schema: { properties: { email: { type: 'string' } } } })
  @Post('/forgot-password')
  async forgotPassword(@Body() { email }: { email: string }) {
    return await this.authService.forgotPassword(email);
  }

  @ApiOperation({ summary: 'Đặt lại mật khẩu' })
  @Post('/reset-password')
  async resetPassword(
    @Body(new ZodValidationPipe(ResetPasswordDto))
    resetPasswordDto: ResetPasswordInput,
  ) {
    return await this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
    );
  }

  @ApiOperation({ summary: 'Gửi mã OTP đến số điện thoại' })
  @ApiBody({ schema: { properties: { phone: { type: 'string' } } } })
  @Post('/send-otp')
  async sendOtp(@Body() { phone }: { phone: string }) {
    return await this.authService.sendOtpToPhone(phone);
  }

  @ApiOperation({ summary: 'Xác thực mã OTP' })
  @Post('/verify-otp')
  async verifyOtp(
    @Body(new ZodValidationPipe(VerifyPhoneDto))
    verifyPhoneDto: VerifyPhoneInput,
  ) {
    return await this.authService.verifyOtp(
      verifyPhoneDto.phone,
      verifyPhoneDto.otp,
    );
  }
}
