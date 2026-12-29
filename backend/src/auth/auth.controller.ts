import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService, REFRESH_TTL_MS } from './auth.service.js';
import { CurrentUser, Public } from './decorators.js';
import type { AuthUser } from './decorators.js';
import { LoginDto } from './login.dto.js';

const COOKIE = 'refresh_token';
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/api/v1/auth',
});
const readCookie = (req: Request) =>
  req.headers.cookie?.split('; ').find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.send(res, await this.auth.login(dto.email, dto.password));
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = readCookie(req);
    if (!token) throw new UnauthorizedException();
    return this.send(res, await this.auth.refresh(token));
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = readCookie(req);
    if (token) await this.auth.logout(token);
    res.clearCookie(COOKIE, cookieOptions());
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  private send(res: Response, session: Awaited<ReturnType<AuthService['login']>>) {
    const { refreshToken, ...body } = session;
    res.cookie(COOKIE, refreshToken, { ...cookieOptions(), maxAge: REFRESH_TTL_MS });
    return body;
  }
}
