import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import { CreateGigDto, MarkGigPaidDto } from './dto/gig.dto';
import { GigsService } from './gigs.service';

@ApiTags('Gigs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('gigs')
export class GigsController {
  constructor(private readonly gigsService: GigsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.gigsService.list(user.userId);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateGigDto) {
    return this.gigsService.create(user.userId, dto);
  }

  @Post(':id/mark-paid')
  markPaid(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MarkGigPaidDto,
  ) {
    return this.gigsService.markPaid(user.userId, id, dto);
  }
}
