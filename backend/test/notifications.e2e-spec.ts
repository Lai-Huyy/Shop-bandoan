import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository';
import { JwtStrategy } from '../src/modules/auth/strategies/jwt.strategy';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

describe('Notifications HTTP', () => {
  let app: INestApplication<App>;
  const repo = { list: jest.fn(), markRead: jest.fn() };
  const id = '6822046c-d5df-4659-8028-79cdf345d872';
  let auth: string;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(NotificationsRepository)
      .useValue(repo)
      .compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.setGlobalPrefix('api/v1');
    await app.init();
    const strategy = mod.get(JwtStrategy);
    jest.spyOn(strategy, 'validate').mockResolvedValue({
      id,
      username: 'user',
      email: 'user@example.org',
      role: 'CUSTOMER',
      fullName: 'Customer',
    });
    auth =
      'Bearer ' +
      new JwtService().sign(
        { sub: id, type: 'access' },
        {
          secret: mod.get(ConfigService).getOrThrow<string>('jwt.accessSecret'),
        },
      );
  });
  afterAll(async () => {
    await app.close();
  });
  const base = '/api/v1/notifications';
  it('requires authentication', () =>
    request(app.getHttpServer()).get(base).expect(401));
  it('paginates current user notifications', async () => {
    repo.list.mockResolvedValue([[], 0, 0]);
    await request(app.getHttpServer())
      .get(base + '?limit=5')
      .set('Authorization', auth)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          success: true,
          data: { items: [], unreadCount: 0 },
        });
      });
    expect(repo.list).toHaveBeenCalledWith(id, 0, 5);
  });
  it('validates pagination and ids', async () => {
    await request(app.getHttpServer())
      .get(base + '?page=0')
      .set('Authorization', auth)
      .expect(400);
    await request(app.getHttpServer())
      .patch(base + '/bad/read')
      .set('Authorization', auth)
      .expect(400);
  });
  it('returns 404 for missing records and supports read-all', async () => {
    repo.markRead.mockResolvedValueOnce(null).mockResolvedValueOnce(1);
    await request(app.getHttpServer())
      .patch(base + '/' + id + '/read')
      .set('Authorization', auth)
      .expect(404);
    await request(app.getHttpServer())
      .patch(base + '/read-all')
      .set('Authorization', auth)
      .expect(200);
    expect(repo.markRead).toHaveBeenLastCalledWith(id, undefined);
  });
});
