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
import { AiGatewayService } from './ai-gateway.service';
import {
  CaptureCsvDto,
  CaptureReceiptDto,
  CaptureTextDto,
  SpeakTextDto,
  TranscribeAudioDto,
} from './dto/capture.dto';

@ApiTags('AI Capture & Review Inbox')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiGatewayService: AiGatewayService) {}

  @Get('provider')
  getProvider() {
    return { activeProvider: this.aiGatewayService.getActiveProviderName() };
  }

  @Get('inbox')
  listInbox(@CurrentUser() user: AuthenticatedUser) {
    return this.aiGatewayService.listInbox(user.userId);
  }

  @Post('capture/text')
  captureText(@CurrentUser() user: AuthenticatedUser, @Body() dto: CaptureTextDto) {
    return this.aiGatewayService.captureText(user.userId, dto);
  }

  @Post('capture/receipt')
  captureReceipt(@CurrentUser() user: AuthenticatedUser, @Body() dto: CaptureReceiptDto) {
    return this.aiGatewayService.captureReceipt(user.userId, dto);
  }

  @Post('capture/csv')
  captureCsv(@CurrentUser() user: AuthenticatedUser, @Body() dto: CaptureCsvDto) {
    return this.aiGatewayService.captureCsvStatement(user.userId, dto);
  }

  @Post('transcribe')
  transcribe(@Body() dto: TranscribeAudioDto) {
    return this.aiGatewayService.transcribeAudio(dto);
  }

  @Post('speak')
  speak(@CurrentUser() user: AuthenticatedUser, @Body() dto: SpeakTextDto) {
    return this.aiGatewayService.synthesizeSpeech(user.userId, dto);
  }

  @Post('inbox/:id/approve')
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.aiGatewayService.approveDraft(user.userId, id);
  }

  @Post('inbox/:id/reject')
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.aiGatewayService.rejectDraft(user.userId, id);
  }
}
