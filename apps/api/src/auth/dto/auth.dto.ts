import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'founder@expensecal.dev' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Udo Ogbulafor' })
  @IsString()
  @Length(2, 160)
  fullName: string;

  @ApiProperty({ minLength: 8, example: 'StrongPass123!' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: 'NGN', default: 'NGN' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  baseCurrency?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'founder@expensecal.dev' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @MinLength(8)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(16)
  refreshToken: string;
}
