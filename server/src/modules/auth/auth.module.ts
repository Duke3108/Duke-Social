import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from 'modules/user/user.module';
import { JwtModule } from '@nestjs/jwt';
import { JwtGuard } from 'modules/auth/guards/jwt.guard';
import { LocalGuard } from 'modules/auth/guards/local.guard';
import { LocalStrategy } from 'modules/auth/strategies/local.strategy';
import { JwtStrategy } from 'modules/auth/strategies/jwt.strategy';
import { MailModule } from 'modules/mail/mail.module';
import { PassportModule } from '@nestjs/passport';
import { OAuth2Service } from 'modules/auth/oauth2.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtGuard,
    LocalGuard,
    LocalStrategy,
    JwtStrategy,
    OAuth2Service,
  ],
  imports: [
    UserModule,
    MailModule,
    PassportModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_ACCESS_TOKEN,
      signOptions: { expiresIn: '1d' },
    }),
  ],
})
export class AuthModule {}
