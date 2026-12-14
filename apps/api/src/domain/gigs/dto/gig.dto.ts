import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class GigSplitRuleDto {
  @ApiProperty()
  @IsUUID()
  targetAccountId: string;

  @ApiProperty({ example: 'Rent Reserve' })
  @IsString()
  @Length(2, 80)
  label: string;

  @ApiProperty({ example: 25 })
  @IsNumber()
  @Min(1)
  @Max(100)
  percentage: number;
}

export class CreateGigDto {
  @ApiProperty({ example: 'Acme Fintech' })
  @IsString()
  @Length(2, 160)
  clientName: string;

  @ApiProperty({ example: 'Backend API Architecture' })
  @IsString()
  @Length(2, 200)
  projectName: string;

  @ApiProperty({ example: '1500.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  expectedAmount: string;

  @ApiProperty({ example: 'USD' })
  @IsString()
  @Length(3, 3)
  currency: string;

  @ApiPropertyOptional({ example: '2026-12-20T00:00:00Z' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ type: [GigSplitRuleDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GigSplitRuleDto)
  splitRules?: GigSplitRuleDto[];
}

export class MarkGigPaidDto {
  @ApiProperty({ description: 'Default receiving BANK account ID (gets remaining unallocated share)' })
  @IsUUID()
  destinationAccountId: string;

  @ApiProperty({ description: 'INCOME_SOURCE account ID (e.g. Income: Gigs & Freelance)' })
  @IsUUID()
  incomeAccountId: string;

  @ApiPropertyOptional({ example: '1625.50', description: 'Optional FX rate to base currency' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,6})?$/)
  fxRateOverride?: string;
}
