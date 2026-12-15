import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Put } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { TokenPair } from '../auth/token.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ChangePasswordDto, DeleteMeDto, UpdateMeDto } from './dto/me.dto';
import { MeService } from './me.service';
import { UserView } from './user.view';

/** Replaces the old /users CRUD. There is no route that takes a user id. */
@Controller('me')
export class MeController {
  constructor(private readonly me: MeService) {}

  @Get()
  get(@CurrentUser() user: AuthUser): Promise<UserView> {
    return this.me.get(user.id);
  }

  @Patch()
  update(@CurrentUser() user: AuthUser, @Body() body: UpdateMeDto): Promise<UserView> {
    return this.me.update(user.id, body);
  }

  @Put('password')
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() body: ChangePasswordDto,
  ): Promise<TokenPair> {
    return this.me.changePassword(user.id, body);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAccount(@CurrentUser() user: AuthUser, @Body() body: DeleteMeDto): Promise<void> {
    return this.me.deleteAccount(user.id, body.password);
  }
}
