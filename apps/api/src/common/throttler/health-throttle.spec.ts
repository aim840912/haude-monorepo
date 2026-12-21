import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types';
import { HealthController } from '@/modules/health/health.controller';
import { SystemController } from '@/modules/system/system.controller';
import { SystemService } from '@/modules/system/system.service';
import { PrismaService } from '@/prisma/prisma.service';
import { THROTTLERS } from './throttlers';

/** Control group: no skip decorator, must hit 429 under the same burst. */
@Controller('control')
class ControlController {
  @Get()
  get() {
    return { ok: true };
  }
}

/**
 * Regression (2026-12-21): Render's health check on /health got 429.
 * `@SkipThrottle()` with no argument only skips a throttler named "default";
 * ours are named short / medium / long, so the endpoints were never exempt.
 */
describe('Endpoints exempt from rate limiting', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([...THROTTLERS])],
      controllers: [HealthController, SystemController, ControlController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: PrismaService, useValue: { $queryRaw: jest.fn() } },
        { provide: SystemService, useValue: { getStatus: () => ({}) } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  const burst = async (path: string, times = 10) => {
    const codes: number[] = [];
    for (let i = 0; i < times; i++) {
      codes.push((await request(app.getHttpServer()).get(path)).status);
    }
    return codes;
  };

  it('control endpoint is throttled (proves the test setup limits at all)', async () => {
    expect(await burst('/control')).toContain(429);
  });

  it.each(['/health', '/health/ready', '/system/status'])(
    '%s never returns 429',
    async (path) => {
      expect(await burst(path)).not.toContain(429);
    },
  );
});
