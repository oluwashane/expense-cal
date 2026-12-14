import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FX_RATE_SCALE,
  normalizeCurrencyCode,
  parseFxRateToScaled,
} from '@expense-cal/shared';
import { LessThanOrEqual, Repository } from 'typeorm';
import { RecordFxRateDto } from './dto/record-fx-rate.dto';
import { FxRateSnapshotEntity } from './entities/fx-rate-snapshot.entity';

@Injectable()
export class FxService {
  constructor(
    @InjectRepository(FxRateSnapshotEntity)
    private readonly fxRepo: Repository<FxRateSnapshotEntity>,
  ) {}

  async recordRate(userId: string, dto: RecordFxRateDto): Promise<FxRateSnapshotEntity> {
    const fromCurrency = normalizeCurrencyCode(dto.fromCurrency);
    const toCurrency = normalizeCurrencyCode(dto.toCurrency);
    if (fromCurrency === toCurrency) {
      throw new BadRequestException('fromCurrency and toCurrency must differ.');
    }

    const rateScaled = parseFxRateToScaled(dto.rate);
    const snapshot = this.fxRepo.create({
      userId,
      fromCurrency,
      toCurrency,
      rateScaled: rateScaled.toString(),
      effectiveAt: dto.effectiveAt ? new Date(dto.effectiveAt) : new Date(),
      source: dto.source ?? 'MANUAL',
    });
    return this.fxRepo.save(snapshot);
  }

  async listRates(userId: string): Promise<FxRateSnapshotEntity[]> {
    return this.fxRepo.find({
      where: { userId },
      order: { effectiveAt: 'DESC' },
      take: 100,
    });
  }

  /**
   * Resolves the 6-decimal fixed-point FX rate converting `fromCurrency` -> `toCurrency`
   * as of `asOf` (defaults to now). Returns 1_000_000n if currencies match.
   */
  async resolveRateScaled(
    userId: string,
    fromCurrency: string,
    toCurrency: string,
    asOf: Date = new Date(),
  ): Promise<bigint> {
    const from = normalizeCurrencyCode(fromCurrency);
    const to = normalizeCurrencyCode(toCurrency);
    if (from === to) {
      return FX_RATE_SCALE;
    }

    const direct = await this.fxRepo.findOne({
      where: {
        userId,
        fromCurrency: from,
        toCurrency: to,
        effectiveAt: LessThanOrEqual(asOf),
      },
      order: { effectiveAt: 'DESC' },
    });
    if (direct) {
      return BigInt(direct.rateScaled);
    }

    // Fallback to latest available snapshot if transaction date predates earliest recorded rate
    const latestDirect = await this.fxRepo.findOne({
      where: { userId, fromCurrency: from, toCurrency: to },
      order: { effectiveAt: 'DESC' },
    });
    if (latestDirect) {
      return BigInt(latestDirect.rateScaled);
    }

    throw new NotFoundException(
      `No FX rate recorded for ${from} -> ${to}. Record an FX rate snapshot or provide an explicit fxRate override.`,
    );
  }
}
