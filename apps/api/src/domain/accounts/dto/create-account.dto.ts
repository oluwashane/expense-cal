import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccountType, LifeBucket } from '@expense-cal/shared';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({ example: 'GTBank Main Checking' })
  @IsString()
  @Length(2, 120)
  name: string;

  @ApiProperty({ enum: AccountType, example: AccountType.BANK })
  @IsEnum(AccountType)
  type: AccountType;

  @ApiProperty({ example: 'NGN' })
  @IsString()
  @Length(3, 3)
  currency: string;

  @ApiPropertyOptional({ enum: LifeBucket })
  @IsOptional()
  @IsEnum(LifeBucket)
  lifeBucket?: LifeBucket;
}
