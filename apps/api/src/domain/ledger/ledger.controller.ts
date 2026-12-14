import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import {
  PostLedgerTransactionDto,
  QuickPostFlowDto,
  ReconcileCashDto,
  ReverseTransactionDto,
} from './dto/ledger.dto';
import { LedgerService } from './ledger.service';

@ApiTags('Ledger')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ledger')
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Get('transactions')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    return this.ledgerService.listTransactions(
      user.userId,
      Number.isNaN(parsedLimit) ? 50 : parsedLimit,
    );
  }

  @Post('transactions')
  postTransaction(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PostLedgerTransactionDto,
  ) {
    return this.ledgerService.postTransaction(user.userId, dto);
  }

  @Post('quick-post')
  quickPost(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: QuickPostFlowDto,
  ) {
    return this.ledgerService.quickPostFlow(user.userId, dto);
  }

  @Post('transactions/:id/reverse')
  reverse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReverseTransactionDto,
  ) {
    return this.ledgerService.reverseTransaction(user.userId, id, dto);
  }

  @Get('net-worth')
  getNetWorth(@CurrentUser() user: AuthenticatedUser) {
    return this.ledgerService.getNetWorthSummary(user.userId);
  }

  @Post('reconcile-cash')
  reconcileCash(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReconcileCashDto,
  ) {
    return this.ledgerService.reconcileCashWallet(user.userId, dto);
  }

  @Get('export')
  exportLedger(
    @CurrentUser() user: AuthenticatedUser,
    @Query('format') format?: string,
  ) {
    return this.ledgerService.exportLedger(user.userId, format === 'csv' ? 'csv' : 'json');
  }
}
