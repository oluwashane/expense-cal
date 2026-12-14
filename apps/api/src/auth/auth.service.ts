import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { normalizeCurrencyCode } from '@expense-cal/shared';
import { randomBytes } from 'crypto';
import { DataSource, IsNull, Repository } from 'typeorm';
import { AccountsService } from '../domain/accounts/accounts.service';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { UserEntity } from './entities/user.entity';
import { hashPassword, sha256Hex, verifyPassword } from './password.util';

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    baseCurrency: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokenRepo: Repository<RefreshTokenEntity>,
    private readonly accountsService: AccountsService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokenResponse> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const baseCurrency = normalizeCurrencyCode(
      dto.baseCurrency ?? this.config.get<string>('DEFAULT_BASE_CURRENCY', 'NGN'),
    );

    const user = await this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const created = userRepo.create({
        email,
        fullName: dto.fullName.trim(),
        passwordHash: hashPassword(dto.password),
        baseCurrency,
      });
      const saved = await userRepo.save(created);
      await this.accountsService.seedDefaultAccounts(saved.id, baseCurrency, manager);
      return saved;
    });

    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return this.issueTokens(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthTokenResponse> {
    const tokenHash = sha256Hex(dto.refreshToken);
    const existing = await this.refreshTokenRepo.findOne({
      where: { tokenHash, revokedAt: IsNull() },
      relations: { user: true },
    });

    if (!existing || existing.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }

    existing.revokedAt = new Date();
    await this.refreshTokenRepo.save(existing);

    return this.issueTokens(existing.user);
  }

  async logout(dto: RefreshTokenDto): Promise<{ success: true }> {
    const tokenHash = sha256Hex(dto.refreshToken);
    await this.refreshTokenRepo.update(
      { tokenHash, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    return { success: true };
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      baseCurrency: user.baseCurrency,
      createdAt: user.createdAt,
    };
  }

  private async issueTokens(user: UserEntity): Promise<AuthTokenResponse> {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      baseCurrency: user.baseCurrency,
    });

    const rawRefreshToken = randomBytes(48).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await this.refreshTokenRepo.save(
      this.refreshTokenRepo.create({
        userId: user.id,
        tokenHash: sha256Hex(rawRefreshToken),
        expiresAt,
        revokedAt: null,
      }),
    );

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        baseCurrency: user.baseCurrency,
      },
    };
  }
}
