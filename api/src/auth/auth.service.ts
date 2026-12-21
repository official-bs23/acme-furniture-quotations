import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { and, eq, isNull } from 'drizzle-orm';
import { CallerContext } from '../common/caller-context';
import { Clock } from '../common/clock';
import { AppError, notFound, unauthenticated } from '../common/errors';
import { uuidv7 } from '../common/ids';
import { APP_CONFIG, AppConfig } from '../config/config';
import { DATABASE, Database } from '../database/database';
import { refreshTokens, users } from '../database/schema';
import { PasswordService } from './passwords';
import { hashToken, newRefreshToken, toClaims } from './tokens';

export interface TokenPair {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token: string;
  refresh_expires_at: Date;
}

type UserRow = typeof users.$inferSelect;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
    private readonly clock: Clock,
  ) {}

  async login(email: string, password: string): Promise<TokenPair> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    const valid = user?.isActive ? await this.passwords.verify(user.passwordHash, password) : false;
    if (!user || !valid) throw new AppError(401, 'INVALID_CREDENTIALS');
    return this.issue(user, uuidv7());
  }

  /** Swaps a refresh token for a new pair. Reusing a token that was already swapped revokes its whole family. */
  async refresh(refreshToken: string): Promise<TokenPair> {
    const [stored] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hashToken(refreshToken)));
    if (!stored) throw unauthenticated();
    const now = this.clock.now();
    if (stored.revokedAt) {
      await this.revokeFamily(stored.familyId, now);
      throw unauthenticated();
    }
    if (stored.expiresAt <= now) throw unauthenticated();
    const revoked = await this.db
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(and(eq(refreshTokens.id, stored.id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    if (revoked.length === 0) throw unauthenticated();
    const [user] = await this.db.select().from(users).where(eq(users.id, stored.userId));
    if (!user?.isActive) throw unauthenticated();
    return this.issue(user, stored.familyId);
  }

  async logout(caller: CallerContext, refreshToken: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: this.clock.now() })
      .where(
        and(
          eq(refreshTokens.tokenHash, hashToken(refreshToken)),
          eq(refreshTokens.userId, caller.userId),
          isNull(refreshTokens.revokedAt),
        ),
      );
  }

  async me(caller: CallerContext) {
    const [user] = await this.db
      .select({ id: users.id, email: users.email, full_name: users.fullName, role: users.role })
      .from(users)
      .where(eq(users.id, caller.userId));
    if (!user) throw notFound();
    return user;
  }

  private async revokeFamily(familyId: string, now: Date): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  private async issue(user: UserRow, familyId: string): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(toClaims({ userId: user.id, role: user.role }), {
      expiresIn: this.config.accessTokenTtlSeconds,
      algorithm: 'HS256',
    });
    const refreshToken = newRefreshToken();
    const expiresAt = new Date(this.clock.now().getTime() + this.config.refreshTokenTtlDays * 86_400_000);
    await this.db
      .insert(refreshTokens)
      .values({ userId: user.id, familyId, tokenHash: hashToken(refreshToken), expiresAt });
    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: this.config.accessTokenTtlSeconds,
      refresh_token: refreshToken,
      refresh_expires_at: expiresAt,
    };
  }
}
