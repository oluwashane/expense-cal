import { Injectable } from '@nestjs/common';
import {
  BrainSignalSeverity,
  BrainSignalType,
} from '@expense-cal/shared';
import {
  ALLOWED_OPERATOR_TOOLS,
  PlannedOperatorActionDto,
} from '../analytics/dto/analytics.dto';

export interface CandidateBrainSignal {
  signalType: BrainSignalType;
  severity: BrainSignalSeverity;
  title: string;
  explanation: string;
  evidence: string[];
  suggestedActions: PlannedOperatorActionDto[];
  dedupeKey: string;
}

export interface CriticVerdict {
  approved: boolean;
  reasons: string[];
  verifiedActions: PlannedOperatorActionDto[];
}

/**
 * Independent Deterministic Critic Gate:
 * Ensures no Finance Brain signal or suggested action ever references
 * an unknown tool, an unowned/hallucinated accountId, or lacks ledger evidence.
 */
@Injectable()
export class BrainCriticService {
  verifySignal(
    candidate: CandidateBrainSignal,
    validAccountIds: Set<string>,
  ): CriticVerdict {
    const reasons: string[] = [];

    if (!candidate.title.trim() || candidate.evidence.length === 0) {
      reasons.push('Signal must include grounded ledger evidence.');
    }

    const verifiedActions: PlannedOperatorActionDto[] = [];
    for (const action of candidate.suggestedActions) {
      if (!ALLOWED_OPERATOR_TOOLS.includes(action.tool)) {
        reasons.push(`Disallowed tool "${action.tool}" rejected by Critic.`);
        continue;
      }

      const accountIdFields = [
        'accountId',
        'debitAccountId',
        'creditAccountId',
        'cashAccountId',
        'leakageExpenseAccountId',
        'sourceAccountId',
        'destinationAccountId',
        'incomeAccountId',
      ];

      let invalidAccountRef = false;
      for (const field of accountIdFields) {
        const val = action.args[field];
        if (typeof val === 'string' && !validAccountIds.has(val)) {
          reasons.push(`Hallucinated or unowned ${field} "${val}" rejected by Critic.`);
          invalidAccountRef = true;
        }
      }

      if (!invalidAccountRef) {
        verifiedActions.push(action);
      }
    }

    return {
      approved: reasons.length === 0,
      reasons,
      verifiedActions,
    };
  }
}
