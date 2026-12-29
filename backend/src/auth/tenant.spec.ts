import { describe, expect, it } from 'vitest';
import { tenantWhere } from './tenant.js';

describe('tenant isolation', () => {
  it('restricts a manager to the own organization', () => expect(tenantWhere({ sub: '1', role: 'FARM_MANAGER', organizationId: 'a' })).toEqual({ organizationId: 'a' }));
  it('restricts an operator to the own organization', () => expect(tenantWhere({ sub: '1', role: 'OPERATOR', organizationId: 'b' })).toEqual({ organizationId: 'b' }));
  it('does not restrict a platform administrator', () => expect(tenantWhere({ sub: '1', role: 'PLATFORM_ADMIN', organizationId: null })).toEqual({}));
  it('rejects a user without organization', () => expect(() => tenantWhere({ sub: '1', role: 'OPERATOR', organizationId: null })).toThrow('No organization'));
});
