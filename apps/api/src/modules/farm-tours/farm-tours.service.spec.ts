import { Test, TestingModule } from '@nestjs/testing';
import { FarmToursService } from './farm-tours.service';
import { PrismaService } from '@/prisma/prisma.service';
import { SupabaseService } from '@/common/supabase';
import { NotificationsService } from '../notifications/notifications.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { FarmTourStatus, FarmTourType } from '@prisma/client';
import { CreateFarmTourDto } from './dto/create-farm-tour.dto';

// Mock uuid to avoid ESM issues
jest.mock('uuid', () => ({
  v4: () => 'mocked-uuid',
}));

describe('FarmToursService', () => {
  let service: FarmToursService;

  // Mock Prisma
  const mockPrismaService = {
    farmTour: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    farmTourBooking: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    farmTourImage: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      aggregate: jest.fn(),
    },
    $transaction: jest.fn((callbacks) => {
      if (Array.isArray(callbacks)) {
        return Promise.all(callbacks);
      }
      return callbacks;
    }),
  };

  // Mock Supabase
  const mockSupabaseService = {
    createSignedUploadUrl: jest.fn(),
    getPublicUrl: jest.fn(),
    deleteFile: jest.fn(),
  };

  const mockNotifications = {
    createNewBookingNotification: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FarmToursService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: SupabaseService,
          useValue: mockSupabaseService,
        },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<FarmToursService>(FarmToursService);

    jest.clearAllMocks();
  });

  // ========================================
  // 查詢方法測試
  // ========================================

  describe('findAll', () => {
    it('應回傳所有活躍農場體驗', async () => {
      const mockTours = [
        { id: 'tour-1', name: '採茶體驗', isActive: true },
        { id: 'tour-2', name: '製茶體驗', isActive: true },
      ];
      mockPrismaService.farmTour.findMany.mockResolvedValue(mockTours);

      const result = await service.findAll();

      expect(result).toEqual(mockTours);
      expect(mockPrismaService.farmTour.findMany).toHaveBeenCalledWith({
        where: { isActive: true, isDraft: false },
        include: { images: { orderBy: { displayPosition: 'asc' } } },
        orderBy: { date: 'asc' },
      });
    });
  });

  describe('findUpcoming', () => {
    it('應回傳即將舉行的體驗', async () => {
      const mockTours = [{ id: 'tour-1', status: FarmTourStatus.upcoming }];
      mockPrismaService.farmTour.findMany.mockResolvedValue(mockTours);

      const result = await service.findUpcoming();

      expect(result).toEqual(mockTours);
      expect(mockPrismaService.farmTour.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          isDraft: false,
          status: FarmTourStatus.upcoming,
          date: { gte: expect.any(Date) },
        },
        include: { images: { orderBy: { displayPosition: 'asc' } } },
        orderBy: { date: 'asc' },
      });
    });
  });

  describe('findOnePublic', () => {
    it('帶出圖片（第一張是封面），但不帶預約人資料', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({ id: 'tour-1' });

      await service.findOnePublic('tour-1');

      expect(mockPrismaService.farmTour.findUnique).toHaveBeenCalledWith({
        where: { id: 'tour-1', isActive: true, isDraft: false },
        include: { images: { orderBy: { displayPosition: 'asc' } } },
      });
    });
  });

  describe('findOne', () => {
    const tourId = 'tour-123';

    it('應回傳單一農場體驗，且不帶出預約人資料（公開端點共用此方法）', async () => {
      const mockTour = { id: tourId, name: '採茶體驗' };
      mockPrismaService.farmTour.findUnique.mockResolvedValue(mockTour);

      const result = await service.findOne(tourId);

      expect(result).toEqual(mockTour);
      expect(mockPrismaService.farmTour.findUnique).toHaveBeenCalledWith({
        where: { id: tourId },
      });
    });

    it('找不到應拋出 NotFoundException', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue(null);

      await expect(service.findOne(tourId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAllAdmin', () => {
    it('應回傳所有體驗含預約資訊', async () => {
      const mockTours = [
        { id: 'tour-1', name: '採茶', bookings: [], isActive: true },
        { id: 'tour-2', name: '製茶', bookings: [], isActive: false },
      ];
      mockPrismaService.farmTour.findMany.mockResolvedValue(mockTours);

      const result = await service.findAllAdmin();

      expect(result).toEqual(mockTours);
      expect(mockPrismaService.farmTour.findMany).toHaveBeenCalledWith({
        include: { bookings: true },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  // ========================================
  // 命令方法測試
  // ========================================

  describe('createDraft', () => {
    it('應建立草稿農場體驗', async () => {
      const mockDraft = {
        id: 'draft-1',
        name: '未命名活動',
        isDraft: true,
        images: [],
      };
      mockPrismaService.farmTour.create.mockResolvedValue(mockDraft);

      const result = await service.createDraft();

      expect(result).toEqual(mockDraft);
      expect(mockPrismaService.farmTour.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: '未命名活動',
          isDraft: true,
        }),
        include: { images: true },
      });
    });
  });

  describe('create', () => {
    const createDto: CreateFarmTourDto = {
      name: '採茶體驗',
      description: '親自體驗採茶樂趣',
      date: '2024-03-01',
      startTime: '09:00',
      endTime: '12:00',
      price: 500,
      maxParticipants: 20,
      location: '南投茶園',
      status: FarmTourStatus.upcoming,
      type: FarmTourType.tour,
    };

    it('應成功建立農場體驗', async () => {
      const mockTour = { id: 'tour-new', ...createDto };
      mockPrismaService.farmTour.create.mockResolvedValue(mockTour);

      const result = await service.create(createDto);

      expect(result).toEqual(mockTour);
      expect(mockPrismaService.farmTour.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: createDto.name,
          date: new Date(createDto.date),
          price: createDto.price,
        }),
      });
    });
  });

  describe('update', () => {
    const tourId = 'tour-123';
    const updateDto = { name: '更新名稱' };

    it('應成功更新農場體驗', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: tourId,
        bookings: [],
      });
      mockPrismaService.farmTour.update.mockResolvedValue({
        id: tourId,
        ...updateDto,
      });

      const result = await service.update(tourId, updateDto);

      expect(result.name).toBe('更新名稱');
    });

    it('不存在應拋出 NotFoundException', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue(null);

      await expect(service.update(tourId, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    const tourId = 'tour-123';

    it('應成功刪除農場體驗', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: tourId,
        bookings: [],
      });
      mockPrismaService.farmTour.delete.mockResolvedValue({ id: tourId });

      const result = await service.remove(tourId);

      expect(result).toEqual({ message: '農場體驗已刪除' });
    });
  });

  // ========================================
  // 預約相關測試
  // ========================================

  describe('createBooking', () => {
    const userId = 'user-123';
    const bookingDto = {
      tourId: 'tour-123',
      participants: 2,
      contactName: '王小明',
      contactPhone: '0912345678',
    };

    const openTour = {
      id: bookingDto.tourId,
      date: new Date('2099-01-01'),
      maxParticipants: 20,
      currentParticipants: 5,
      isActive: true,
      isDraft: false,
      status: 'upcoming',
    };

    /** 互動式交易：把 mockPrismaService 當成 tx 傳入 */
    const runInteractiveTransaction = () =>
      mockPrismaService.$transaction.mockImplementation(
        (cb: (tx: typeof mockPrismaService) => unknown) =>
          cb(mockPrismaService),
      );

    it('應成功建立預約：先在交易內加人數，再以加完後的實際上限檢查', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue(openTour);
      runInteractiveTransaction();
      mockPrismaService.farmTour.update.mockResolvedValue({
        currentParticipants: 7,
        maxParticipants: 20,
      });
      mockPrismaService.farmTourBooking.create.mockResolvedValue({
        id: 'booking-new',
        ...bookingDto,
        userId,
      });

      const result = await service.createBooking(userId, bookingDto);

      expect(result).toHaveProperty('id', 'booking-new');
      expect(mockPrismaService.farmTour.update).toHaveBeenCalledWith({
        where: { id: 'tour-123' },
        data: { currentParticipants: { increment: 2 } },
        select: { currentParticipants: true, maxParticipants: true },
      });
    });

    describe('後台通知', () => {
      const tour = {
        ...openTour,
        name: '採茶體驗',
        date: new Date('2099-01-01'),
      };

      beforeEach(() => {
        mockNotifications.createNewBookingNotification.mockClear();
        mockPrismaService.farmTour.findUnique.mockResolvedValue(tour);
        runInteractiveTransaction();
        mockPrismaService.farmTour.update.mockResolvedValue({
          currentParticipants: 7,
          maxParticipants: 20,
        });
        mockPrismaService.farmTourBooking.create.mockResolvedValue({
          id: 'booking-new',
          ...bookingDto,
        });
      });

      it('預約成功後通知後台', async () => {
        await service.createBooking(userId, bookingDto);

        expect(
          mockNotifications.createNewBookingNotification,
        ).toHaveBeenCalledWith({
          bookingId: 'booking-new',
          tourId: 'tour-123',
          tourName: '採茶體驗',
          tourDate: '2099-01-01',
          contactName: '王小明',
          participants: 2,
        });
      });

      it('通知失敗不影響預約', async () => {
        mockNotifications.createNewBookingNotification.mockRejectedValueOnce(
          new Error('db down'),
        );

        await expect(
          service.createBooking(userId, bookingDto),
        ).resolves.toHaveProperty('id', 'booking-new');
      });

      it('名額被搶走時不通知', async () => {
        mockPrismaService.farmTour.update.mockResolvedValue({
          currentParticipants: 21,
          maxParticipants: 20,
        });

        await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
          BadRequestException,
        );
        expect(
          mockNotifications.createNewBookingNotification,
        ).not.toHaveBeenCalled();
      });
    });

    it('並行預約搶走名額時拋錯（交易回滾），且不建立預約', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue(openTour);
      runInteractiveTransaction();
      mockPrismaService.farmTour.update.mockResolvedValue({
        currentParticipants: 21,
        maxParticipants: 20,
      });

      await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrismaService.farmTourBooking.create).not.toHaveBeenCalled();
    });

    it('後台同時調低上限時也擋得住（比的是寫入當下的上限，不是先前讀到的）', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue(openTour); // 讀到 max 20
      runInteractiveTransaction();
      mockPrismaService.farmTour.update.mockResolvedValue({
        currentParticipants: 7,
        maxParticipants: 6, // 後台已改成 6
      });

      await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrismaService.farmTourBooking.create).not.toHaveBeenCalled();
    });

    it.each([
      ['未上架', { isActive: false }],
      ['草稿', { isDraft: true }],
      ['已結束', { status: 'completed' }],
      ['已取消', { status: 'cancelled' }],
    ])('%s的行程不可預約', async (_label, override) => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        ...openTour,
        ...override,
      });

      await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    describe('行程日期（以台灣時間為準）', () => {
      // 2026-03-10 00:30 in Taiwan, still 2026-03-09 in UTC
      beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-03-09T16:30:00Z') });
      });
      afterEach(() => {
        jest.useRealTimers();
      });

      it('昨天的行程不可預約，即使狀態仍是 upcoming', async () => {
        mockPrismaService.farmTour.findUnique.mockResolvedValue({
          ...openTour,
          date: new Date('2026-03-09'),
        });

        await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
          '此行程已結束，無法預約',
        );
        expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
      });

      it('今天的行程仍可預約', async () => {
        mockPrismaService.farmTour.findUnique.mockResolvedValue({
          ...openTour,
          date: new Date('2026-03-10'),
        });
        runInteractiveTransaction();
        mockPrismaService.farmTour.update.mockResolvedValue({
          currentParticipants: 7,
          maxParticipants: 20,
        });
        mockPrismaService.farmTourBooking.create.mockResolvedValue({
          id: 'booking-new',
        });

        await expect(
          service.createBooking(userId, bookingDto),
        ).resolves.toHaveProperty('id', 'booking-new');
      });
    });

    it('名額不足應拋出 BadRequestException', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: bookingDto.tourId,
        maxParticipants: 20,
        currentParticipants: 19, // 只剩 1 個名額
        bookings: [],
      });

      await expect(service.createBooking(userId, bookingDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getUserBookings', () => {
    const userId = 'user-123';

    it('應回傳使用者的所有預約', async () => {
      const mockBookings = [
        { id: 'booking-1', tour: { id: 'tour-1', name: '採茶' } },
      ];
      mockPrismaService.farmTourBooking.findMany.mockResolvedValue(
        mockBookings,
      );

      const result = await service.getUserBookings(userId);

      expect(result).toEqual(mockBookings);
      expect(mockPrismaService.farmTourBooking.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: { tour: true },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('cancelBooking', () => {
    const userId = 'user-123';
    const bookingId = 'booking-123';

    const activeBooking = {
      id: bookingId,
      userId,
      tourId: 'tour-123',
      participants: 2,
      status: 'confirmed',
    };

    beforeEach(() => {
      mockPrismaService.$transaction.mockImplementation(
        (cb: (tx: typeof mockPrismaService) => unknown) =>
          cb(mockPrismaService),
      );
    });

    it('應成功取消預約，並歸還名額', async () => {
      mockPrismaService.farmTourBooking.findUnique.mockResolvedValue(
        activeBooking,
      );
      mockPrismaService.farmTourBooking.updateMany.mockResolvedValue({
        count: 1,
      });

      const result = await service.cancelBooking(userId, bookingId);

      expect(result).toEqual({ message: '預約已取消' });
      expect(mockPrismaService.farmTourBooking.updateMany).toHaveBeenCalledWith(
        {
          where: { id: bookingId, userId, status: { not: 'cancelled' } },
          data: { status: 'cancelled' },
        },
      );
      expect(mockPrismaService.farmTour.update).toHaveBeenCalledWith({
        where: { id: 'tour-123' },
        data: { currentParticipants: { decrement: 2 } },
      });
    });

    it('重複取消（含並行）不再扣人數', async () => {
      mockPrismaService.farmTourBooking.findUnique.mockResolvedValue(
        activeBooking,
      );
      mockPrismaService.farmTourBooking.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrismaService.farmTour.update).not.toHaveBeenCalled();
    });

    it('預約不存在應拋出 NotFoundException', async () => {
      mockPrismaService.farmTourBooking.findUnique.mockResolvedValue(null);

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('非本人預約應拋出 BadRequestException', async () => {
      mockPrismaService.farmTourBooking.findUnique.mockResolvedValue({
        id: bookingId,
        userId: 'other-user',
        tourId: 'tour-123',
      });

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ========================================
  // 圖片管理測試
  // ========================================

  describe('getUploadUrl', () => {
    const farmTourId = 'tour-123';
    const fileName = 'test.jpg';

    it('應回傳簽名上傳 URL', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: farmTourId,
        bookings: [],
      });
      mockSupabaseService.createSignedUploadUrl.mockResolvedValue({
        signedUrl: 'https://upload.example.com',
        path: `${farmTourId}/uuid.jpg`,
      });
      mockSupabaseService.getPublicUrl.mockReturnValue(
        'https://public.example.com/image.jpg',
      );

      const result = await service.getUploadUrl(farmTourId, fileName);

      expect(result).toHaveProperty('uploadUrl');
      expect(result).toHaveProperty('publicUrl');
    });
  });

  describe('addImage', () => {
    const farmTourId = 'tour-123';
    const imageDto = {
      storageUrl: 'https://example.com/img.jpg',
      filePath: 'tour-123/img.jpg',
    };

    it('應成功新增圖片', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: farmTourId,
        bookings: [],
      });
      mockPrismaService.farmTourImage.aggregate.mockResolvedValue({
        _max: { displayPosition: 1 },
      });
      mockPrismaService.farmTourImage.create.mockResolvedValue({
        id: 'img-new',
        ...imageDto,
      });

      const result = await service.addImage(farmTourId, imageDto);

      expect(result).toHaveProperty('id', 'img-new');
    });
  });

  describe('updateImage', () => {
    const farmTourId = 'tour-123';
    const imageId = 'img-123';

    it('應成功更新圖片', async () => {
      mockPrismaService.farmTourImage.findFirst.mockResolvedValue({
        id: imageId,
        farmTourId,
      });
      mockPrismaService.farmTourImage.update.mockResolvedValue({
        id: imageId,
        altText: '新描述',
      });

      const result = await service.updateImage(farmTourId, imageId, {
        altText: '新描述',
      });

      expect(result.altText).toBe('新描述');
    });

    it('圖片不存在應拋出 NotFoundException', async () => {
      mockPrismaService.farmTourImage.findFirst.mockResolvedValue(null);

      await expect(
        service.updateImage(farmTourId, imageId, {}),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeImage', () => {
    const farmTourId = 'tour-123';
    const imageId = 'img-123';

    it('應成功刪除圖片', async () => {
      mockPrismaService.farmTourImage.findFirst.mockResolvedValue({
        id: imageId,
        farmTourId,
        filePath: 'tour-123/img.jpg',
      });
      mockSupabaseService.deleteFile.mockResolvedValue(undefined);
      mockPrismaService.farmTourImage.delete.mockResolvedValue({ id: imageId });

      const result = await service.removeImage(farmTourId, imageId);

      expect(result).toEqual({ message: '圖片已刪除' });
    });

    it('Storage 刪除失敗仍應刪除記錄', async () => {
      mockPrismaService.farmTourImage.findFirst.mockResolvedValue({
        id: imageId,
        farmTourId,
        filePath: 'tour-123/img.jpg',
      });
      mockSupabaseService.deleteFile.mockRejectedValue(new Error('error'));
      mockPrismaService.farmTourImage.delete.mockResolvedValue({ id: imageId });

      const result = await service.removeImage(farmTourId, imageId);

      expect(result).toEqual({ message: '圖片已刪除' });
    });
  });

  describe('reorderImages', () => {
    const farmTourId = 'tour-123';

    it('應成功重新排序', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: farmTourId,
        bookings: [],
      });
      mockPrismaService.farmTourImage.updateMany.mockResolvedValue({
        count: 1,
      });
      mockPrismaService.$transaction.mockResolvedValue([{}, {}, {}]);
      mockPrismaService.farmTourImage.findMany.mockResolvedValue([
        { id: 'img-2', displayPosition: 0 },
        { id: 'img-1', displayPosition: 1 },
      ]);

      const result = await service.reorderImages(farmTourId, [
        'img-2',
        'img-1',
      ]);

      expect(result).toHaveLength(2);
    });
  });

  describe('getImages', () => {
    const farmTourId = 'tour-123';

    it('應回傳排序後的圖片列表', async () => {
      mockPrismaService.farmTour.findUnique.mockResolvedValue({
        id: farmTourId,
        bookings: [],
      });
      mockPrismaService.farmTourImage.findMany.mockResolvedValue([
        { id: 'img-1', displayPosition: 0 },
      ]);

      const result = await service.getImages(farmTourId);

      expect(result).toHaveLength(1);
    });
  });
});
