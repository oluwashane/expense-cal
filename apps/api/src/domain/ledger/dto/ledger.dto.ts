import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  EntryDirection,
  LifeBucket,
  TransactionProvenance,
} from '@expense-cal/shared';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateNested,
} from 'class-validator';

export class CreateLedgerEntryLineDto {
  @ApiProperty()
  @IsUUID()
  accountId: string;

  @ApiProperty({ enum: EntryDirection })
  @IsEnum(EntryDirection)
  direction: EntryDirection;

  @ApiProperty({
    example: '50000.00',
    description: 'Positive major-unit decimal amount in the account currency',
  })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, { message: 'amount must be a positive decimal string' })
  amount: string;

  @ApiPropertyOptional({
    example: '1625.50',
    description: 'Optional explicit FX rate to user base currency (up to 6 decimal places)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,6})?$/)
  fxRateOverride?: string;

  @ApiPropertyOptional({ enum: LifeBucket })
  @IsOptional()
  @IsEnum(LifeBucket)
  lifeBucket?: LifeBucket;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 240)
  memo?: string;
}

export class PostLedgerTransactionDto {
  @ApiProperty({ example: 'ATM Cash Withdrawal' })
  @IsString()
  @Length(2, 280)
  description: string;

  @ApiPropertyOptional({ example: '2026-12-08T14:30:00Z' })
  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @ApiPropertyOptional({ example: 'GTBank ATM' })
  @IsOptional()
  @IsString()
  @Length(1, 160)
  merchantNormalized?: string;

  @ApiPropertyOptional({ enum: TransactionProvenance, default: TransactionProvenance.MANUAL })
  @IsOptional()
  @IsEnum(TransactionProvenance)
  provenance?: TransactionProvenance;

  @ApiPropertyOptional({ example: 'atm-2026-12-08-001' })
  @IsOptional()
  @IsString()
  @Length(4, 128)
  idempotencyKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @ApiProperty({ type: [CreateLedgerEntryLineDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => CreateLedgerEntryLineDto)
  entries: CreateLedgerEntryLineDto[];
}

export class QuickPostFlowDto {
  @ApiProperty({ example: 'Client X Landing Page Gig Payout' })
  @IsString()
  @Length(2, 280)
  description: string;

  @ApiProperty({ description: 'Account being DEBITED (destination of funds or expense category)' })
  @IsUUID()
  debitAccountId: string;

  @ApiProperty({ description: 'Account being CREDITED (source of funds or income source)' })
  @IsUUID()
  creditAccountId: string;

  @ApiProperty({ example: '1500.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  amount: string;

  @ApiPropertyOptional({ example: '1625.50' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,6})?$/)
  fxRateOverride?: string;

  @ApiPropertyOptional({ enum: LifeBucket })
  @IsOptional()
  @IsEnum(LifeBucket)
  lifeBucket?: LifeBucket;

  @ApiPropertyOptional({ example: '2026-12-08T14:30:00Z' })
  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(4, 128)
  idempotencyKey?: string;
}

export class ReverseTransactionDto {
  @ApiProperty({ example: 'Duplicate manual entry' })
  @IsString()
  @Length(2, 240)
  reason: string;
}

export class ReconcileCashDto {
  @ApiProperty({ description: 'CASH_WALLET account ID' })
  @IsUUID()
  cashAccountId: string;

  @ApiProperty({ description: 'EXPENSE_CATEGORY account ID for untracked cash leakage' })
  @IsUUID()
  leakageExpenseAccountId: string;

  @ApiProperty({ example: '12000.00', description: 'Actual physical cash remaining in wallet' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  countedCashAmount: string;

  @ApiPropertyOptional({ example: 'Weekly pocket cash check' })
  @IsOptional()
  @IsString()
  @Length(2, 240)
  memo?: string;
}
