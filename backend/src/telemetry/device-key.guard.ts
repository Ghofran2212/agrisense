import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Devices are not users: they authenticate with a shared ingestion key. */
@Injectable()
export class DeviceKeyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const expected = process.env.INGEST_KEY;
    const received = String(ctx.switchToHttp().getRequest().headers['x-api-key'] ?? '');
    if (!expected || !timingSafeEqual(digest(received), digest(expected))) throw new UnauthorizedException();
    return true;
  }
}
