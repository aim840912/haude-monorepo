import { DashboardAnalyticsService } from './dashboard-analytics.service';
import { OrderStatsService } from './order-stats.service';
import type { PrismaService } from '@/prisma/prisma.service';

// The dashboard once summed the first page of orders, cancelled ones included
describe('營收與銷量不計入已取消、已退款的訂單', () => {
  const excluded = { status: { notIn: ['cancelled', 'refunded'] } };

  it('總營收', async () => {
    const aggregate = jest
      .fn()
      .mockResolvedValue({ _sum: { totalAmount: 98000 } });
    const service = new OrderStatsService({
      order: {
        count: jest.fn().mockResolvedValue(35),
        aggregate,
        groupBy: jest.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaService);

    const stats = await service.getOrderStats();

    expect(stats).toMatchObject({ totalOrders: 35, totalRevenue: 98000 });
    expect(aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: excluded }),
    );
  });

  it('熱門產品', async () => {
    const groupBy = jest.fn().mockResolvedValue([]);
    const service = new DashboardAnalyticsService({
      orderItem: { groupBy },
      product: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService);

    await service.getTopProducts();

    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ where: { order: excluded } }),
    );
  });
});
