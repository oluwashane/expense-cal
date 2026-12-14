import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GoalPriority } from '@expense-cal/shared';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';

export class CreateGoalDto {
  @ApiProperty({ example: 'Buy Toyota Camry 2022' })
  @IsString()
  @Length(2, 140)
  name: string;

  @ApiProperty({ description: 'Linked GOAL_SINKING_FUND or INVESTMENT account ID' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ example: '12000000.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  targetAmount: string;

  @ApiPropertyOptional({ example: '2027-12-31T00:00:00Z' })
  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @ApiPropertyOptional({ enum: GoalPriority, default: GoalPriority.HIGH })
  @IsOptional()
  @IsEnum(GoalPriority)
  priority?: GoalPriority;
}

export class ContributeGoalDto {
  @ApiProperty({ description: 'Source BANK or CASH_WALLET account ID' })
  @IsUUID()
  sourceAccountId: string;

  @ApiProperty({ example: '250000.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  amount: string;

  @ApiPropertyOptional({ example: 'Monthly Car Fund transfer' })
  @IsOptional()
  @IsString()
  @Length(2, 240)
  memo?: string;
}
