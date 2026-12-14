import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IngestionChannel } from '@expense-cal/shared';
import { IsEnum, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CaptureTextDto {
  @ApiProperty({
    example: 'Client paid 500k for landing page gig, withdrew 50k cash, spent 18k on fuel',
  })
  @IsString()
  @Length(3, 4000)
  text: string;

  @ApiPropertyOptional({
    enum: [IngestionChannel.NATURAL_LANGUAGE, IngestionChannel.BANK_ALERT, IngestionChannel.VOICE_NOTE],
    default: IngestionChannel.NATURAL_LANGUAGE,
  })
  @IsOptional()
  @IsEnum(IngestionChannel)
  channel?: IngestionChannel;
}

export class CaptureReceiptDto {
  @ApiProperty({ description: 'Base64-encoded receipt or bank-alert image (without data URI prefix)' })
  @IsString()
  @Length(16, 10_000_000)
  imageBase64: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @Length(5, 64)
  mimeType: string;

  @ApiPropertyOptional({ example: 'Fuel receipt from Total station 18500 NGN' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  hint?: string;
}

export class TranscribeAudioDto {
  @ApiProperty({ description: 'Base64-encoded audio clip (audio/webm, audio/mp4, audio/ogg)' })
  @IsString()
  @Length(16, 15_000_000)
  audioBase64: string;

  @ApiProperty({ example: 'audio/webm' })
  @IsString()
  @Length(5, 64)
  mimeType: string;
}

export class SpeakTextDto {
  @ApiProperty({ example: 'I hear you — let us figure out where your money is going together.' })
  @IsString()
  @Length(2, 2000)
  text: string;
}

export class CaptureCsvDto {
  @ApiProperty({ description: 'Raw CSV bank statement text (header + transaction rows)' })
  @IsString()
  @Length(10, 500_000)
  csvText: string;

  @ApiPropertyOptional({ example: 'gtbank-october.csv' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  fileName?: string;
}
