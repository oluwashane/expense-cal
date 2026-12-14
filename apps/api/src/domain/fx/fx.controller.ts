import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import { RecordFxRateDto } from './dto/record-fx-rate.dto';
import { FxService } from './fx.service';

@ApiTags('FX Rates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fx/rates')
export class FxController {
  constructor(private readonly fxService: FxService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.fxService.listRates(user.userId);
  }

  @Post()
  record(@CurrentUser() user: AuthenticatedUser, @Body() dto: RecordFxRateDto) {
    return this.fxService.recordRate(user.userId, dto);
  }
}
