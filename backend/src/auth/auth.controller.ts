import { Res } from '@nestjs/common'
import type { Response } from 'express'
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Request,
  Post,
  UseGuards,
  Patch,
  Delete,
  SerializeOptions,
} from '@nestjs/common'
import { AuthService } from './auth.service'
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { AuthEmailLoginDto } from './dto/auth-email-login.dto'
import { AuthForgotPasswordDto } from './dto/auth-forgot-password.dto'
import { AuthConfirmEmailDto } from './dto/auth-confirm-email.dto'
import { AuthResetPasswordDto } from './dto/auth-reset-password.dto'
import { AuthUpdateDto } from './dto/auth-update.dto'
import { AuthGuard } from '@nestjs/passport'
import { AuthRegisterLoginDto } from './dto/auth-register-login.dto'
import { LoginResponseDto } from './dto/login-response.dto'
import { NullableType } from '../utils/types/nullable.type'
import { User } from '../users/domain/user'
import { RefreshResponseDto } from './dto/refresh-response.dto'
import type { RequestWithUser } from '../utils/types/request-with-user.type'
import type { JwtPayloadType } from './strategies/types/jwt-payload.type'
import type { JwtRefreshPayloadType } from './strategies/types/jwt-refresh-payload.type'

@ApiTags('Auth')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(private readonly service: AuthService) {}

  private setSession<T extends RefreshResponseDto>(res: Response, data: T) {
    const { refreshToken, ...result } = data
    res.cookie('refresh', refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      path: '/api/v1/auth',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 86400000,
    })
    return result
  }

  @SerializeOptions({
    groups: ['me'],
  })
  @Post('email/login')
  @ApiOkResponse({
    type: LoginResponseDto,
  })
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body() loginDto: AuthEmailLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.setSession(res, await this.service.validateLogin(loginDto))
  }

  @SerializeOptions({ groups: ['me'] })
  @Post('email/register')
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiNoContentResponse({ description: 'Подтверждение регистрации отправлено по почте' })
  @HttpCode(HttpStatus.OK)
  async register(
    @Body() dto: AuthRegisterLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.service.register(dto)
    if (session) return this.setSession(res, session)
    res.status(HttpStatus.NO_CONTENT)
  }

  @Post('email/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  async confirmEmail(@Body() confirmEmailDto: AuthConfirmEmailDto): Promise<void> {
    return this.service.confirmEmail(confirmEmailDto.hash)
  }

  @Post('email/confirm/new')
  @HttpCode(HttpStatus.NO_CONTENT)
  async confirmNewEmail(@Body() confirmEmailDto: AuthConfirmEmailDto): Promise<void> {
    return this.service.confirmNewEmail(confirmEmailDto.hash)
  }

  @Post('forgot/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async forgotPassword(@Body() forgotPasswordDto: AuthForgotPasswordDto): Promise<void> {
    return this.service.forgotPassword(forgotPasswordDto.email)
  }

  @Post('reset/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() resetPasswordDto: AuthResetPasswordDto): Promise<void> {
    return this.service.resetPassword(resetPasswordDto.hash, resetPasswordDto.password)
  }

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiOkResponse({
    type: User,
  })
  @HttpCode(HttpStatus.OK)
  public me(@Request() request: RequestWithUser<JwtPayloadType>): Promise<NullableType<User>> {
    return this.service.me(request.user)
  }

  @Post('session')
  @HttpCode(HttpStatus.OK)
  checkSession(@Request() req: import('express').Request) {
    return { available: /(?:^|; *)refresh=[^;]+/.test(req.headers.cookie ?? '') }
  }

  @ApiBearerAuth()
  @ApiOkResponse({
    type: RefreshResponseDto,
  })
  @SerializeOptions({
    groups: ['me'],
  })
  @Post('refresh')
  @UseGuards(AuthGuard('jwt-refresh'))
  @HttpCode(HttpStatus.OK)
  public async refresh(
    @Res({ passthrough: true }) res: Response,
    @Request() request: RequestWithUser<JwtRefreshPayloadType>,
  ) {
    return this.setSession(
      res,
      await this.service.refreshToken({
        sessionId: request.user.sessionId,
        hash: request.user.hash,
      }),
    )
  }

  @ApiBearerAuth()
  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.NO_CONTENT)
  public async logout(
    @Res({ passthrough: true }) res: Response,
    @Request() request: RequestWithUser<JwtPayloadType>,
  ): Promise<void> {
    res.clearCookie('refresh', { path: '/api/v1/auth' })
    await this.service.logout({
      sessionId: request.user.sessionId,
    })
  }

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @Patch('me')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: User,
  })
  public update(
    @Request() request: RequestWithUser<JwtPayloadType>,
    @Body() userDto: AuthUpdateDto,
  ): Promise<NullableType<User>> {
    return this.service.update(request.user, userDto)
  }

  @ApiBearerAuth()
  @Delete('me')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.NO_CONTENT)
  public async delete(@Request() request: RequestWithUser<JwtPayloadType>): Promise<void> {
    return this.service.softDelete(request.user)
  }
}
