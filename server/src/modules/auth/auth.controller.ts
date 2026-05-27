import { Controller, Post, Get, Body, UseGuards, Request, HttpCode } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../../common/decorators/public.decorator';
import { OperationLogService } from '../logs/operation-log.service';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private operationLogService: OperationLogService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto, @Request() req) {
    const result = await this.authService.login(loginDto);
    this.operationLogService.log({
      userId: result.user.id,
      action: 'login',
      module: 'auth',
      detail: `User ${loginDto.username} logged in`,
      ip: req.ip,
    });
    return result;
  }

  @Get('profile')
  async getProfile(@Request() req) {
    return this.authService.getProfile(req.user.id);
  }
}
