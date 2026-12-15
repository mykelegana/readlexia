import { Controller, Get } from '@nestjs/common';
import { AuthUser } from '../../src/auth/auth-user';
import { CurrentUser } from '../../src/common/decorators/current-user.decorator';
import { Roles } from '../../src/common/decorators/roles.decorator';

/** Test-only routes protected by @Roles(), used to prove RolesGuard works end to end. */
@Controller('test-probe')
export class StaffProbeController {
  @Roles('admin')
  @Get('admin-only')
  adminOnly(@CurrentUser() user: AuthUser): { role: string } {
    return { role: user.role };
  }

  @Roles('evaluator', 'admin')
  @Get('staff')
  staff(@CurrentUser() user: AuthUser): { role: string } {
    return { role: user.role };
  }
}
