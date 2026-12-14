import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LifeBucket, ObligationCadence } from '@expense-cal/shared';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export enum OperatorExecutionMode {
  CONFIRM = 'CONFIRM',
  AUTONOMOUS = 'AUTONOMOUS',
}

export const ALLOWED_OPERATOR_TOOLS = [
  'createAccount',
  'archiveAccount',
  'clearCustomAccounts',
  'setAccountBalance',
  'resetBalancesToZero',
  'postTransaction',
  'reverseTransaction',
  'reconcileCash',
  'createBudget',
  'updateBudget',
  'deleteBudget',
  'clearAllBudgets',
  'createGoal',
  'updateGoal',
  'deleteGoal',
  'clearAllGoals',
  'contributeGoal',
  'createGig',
  'updateGig',
  'deleteGig',
  'clearAllGigs',
  'markGigPaid',
  'forgetMemory',
  'clearAllMemories',
  'clearAllBrainSignals',
  'clearOtherConversations',
  'addWidget',
  'updateWidget',
  'removeWidget',
  'resetWorkspace',
  'createAutomationRule',
  'deleteAutomationRule',
  'clearAllAutomationRules',
  'createRecurringObligation',
  'markObligationPaid',
  'deleteRecurringObligation',
  'recordFxRate',
  'activateSurvivalMode',
  'undoLastAction',
  'clearEverything',
] as const;

export type OperatorToolName = (typeof ALLOWED_OPERATOR_TOOLS)[number];

export class OperatorCommandDto {
  @ApiProperty({
    example: 'Create a 150000 monthly budget for Essential Needs and tell me my current net worth',
  })
  @IsString()
  @Length(2, 2000)
  prompt: string;

  @ApiPropertyOptional({
    enum: OperatorExecutionMode,
    default: OperatorExecutionMode.CONFIRM,
  })
  @IsOptional()
  @IsEnum(OperatorExecutionMode)
  executionMode?: OperatorExecutionMode;

  @ApiPropertyOptional({ description: 'Existing conversation thread ID (auto-created if omitted)' })
  @IsOptional()
  @IsUUID()
  conversationId?: string;
}

export class CreateConversationDto {
  @ApiPropertyOptional({ example: 'Q4 Leakage & Car Fund Plan' })
  @IsOptional()
  @IsString()
  @Length(1, 160)
  title?: string;
}

export class PlannedOperatorActionDto {
  @ApiProperty({ enum: ALLOWED_OPERATOR_TOOLS })
  @IsIn(ALLOWED_OPERATOR_TOOLS)
  tool: OperatorToolName;

  @ApiProperty({ example: 'Create monthly budget "Essential Needs" for NGN 150,000.00' })
  @IsString()
  @Length(2, 240)
  summary: string;

  @ApiProperty({ type: Object })
  @IsObject()
  args: Record<string, unknown>;
}

export class ExecuteActionPlanDto {
  @ApiProperty({ type: [PlannedOperatorActionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PlannedOperatorActionDto)
  actions: PlannedOperatorActionDto[];
}

export class GenerateAuditDto {
  @ApiPropertyOptional({ default: 30, minimum: 7, maximum: 365 })
  @IsOptional()
  @IsInt()
  @Min(7)
  @Max(365)
  periodDays?: number;
}

export class CreateObligationDto {
  @ApiProperty({ example: 'Apartment Rent' })
  @IsString()
  @Length(2, 140)
  name: string;

  @ApiProperty({ example: '150000' })
  @IsString()
  @Length(1, 32)
  amount: string;

  @ApiPropertyOptional({ example: 'NGN' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiPropertyOptional({ enum: ObligationCadence, default: ObligationCadence.MONTHLY })
  @IsOptional()
  @IsEnum(ObligationCadence)
  cadence?: ObligationCadence;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  nextDueDate?: string;

  @ApiPropertyOptional({ enum: LifeBucket, default: LifeBucket.FIXED_OBLIGATION })
  @IsOptional()
  @IsEnum(LifeBucket)
  lifeBucket?: LifeBucket;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  expenseAccountId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fundingAccountId?: string;
}

export class MarkObligationPaidDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fundingAccountId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  expenseAccountId?: string;
}
