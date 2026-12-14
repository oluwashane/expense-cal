import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BudgetPeriod, LifeBucket } from '@expense-cal/shared';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';

export class CreateBudgetDto {
  @ApiProperty({ example: 'Monthly Food & Dining' })
  @IsString()
  @Length(2, 120)
  name: string;

  @ApiPropertyOptional({ enum: LifeBucket })
  @IsOptional()
  @IsEnum(LifeBucket)
  lifeBucket?: LifeBucket;

  @ApiPropertyOptional({ description: 'Optional specific EXPENSE_CATEGORY account ID' })
  @IsOptional()
  @IsUUID()
  accountId?: string;

  @ApiPropertyOptional({ enum: BudgetPeriod, default: BudgetPeriod.MONTHLY })
  @IsOptional()
  @IsEnum(BudgetPeriod)
  period?: BudgetPeriod;

  @ApiProperty({ example: '150000.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  limitAmount: string;

  @ApiProperty({ example: 'NGN' })
  @IsString()
  @Length(3, 3)
  currency: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  rolloverEnabled?: boolean;
}
