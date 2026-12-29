import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './decorators.js';

/**
 * Prisma filter restricting a query to the caller's organization.
 * Only platform administrators are unrestricted; a user without organization is rejected.
 */
export function tenantWhere(user: AuthUser): { organizationId?: string } {
  if (user.role === 'PLATFORM_ADMIN') return {};
  if (!user.organizationId) throw new ForbiddenException('No organization');
  return { organizationId: user.organizationId };
}
