import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, Length, Matches } from 'class-validator';

export class RecordFxRateDto {
  @ApiProperty({ example: 'USD' })
  @IsString()
  @Length(3, 3)
  fromCurrency: string;

  @ApiProperty({ example: 'NGN' })
  @IsString()
  @Length(3, 3)
  toCurrency: string;

  @ApiProperty({ example: '1625.50', description: 'Decimal exchange rate (up to 6 decimal places)' })
  @IsString()
  @Matches(/^\d+(\.\d{1,6})?$/, { message: 'rate must be a positive decimal with up to 6 places' })
  rate: string;

  @ApiPropertyOptional({ example: '2026-12-08T12:00:00Z' })
  @IsOptional()
  @IsDateString()
  effectiveAt?: string;

  @ApiPropertyOptional({ example: 'MANUAL' })
  @IsOptional()
  @IsString()
  @Length(2, 64)
  source?: string;
}
