import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { SupabaseService } from '@/common/supabase';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateFarmTourDto,
  UpdateFarmTourDto,
  CreateBookingDto,
  CreateFarmTourImageDto,
  UpdateFarmTourImageDto,
} from './dto';
import { Prisma, FarmTourStatus, FarmTourType } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { imageExtension } from '@/common/utils/image-extension';
import { taiwanToday } from '@/common/utils/taiwan-date';

// Storage bucket 名稱
const FARM_TOUR_IMAGES_BUCKET = 'farm-tour-images';

@Injectable()
export class FarmToursService {
  private readonly logger = new Logger(FarmToursService.name);

  constructor(
    private prisma: PrismaService,
    private supabase: SupabaseService,
    private notifications: NotificationsService,
  ) {}

  // ========================================
  // 查詢方法（Query Operations）
  // ========================================

  /**
   * 取得所有農場體驗（公開 API）
   */
  async findAll() {
    // createDraft relies on the isActive default (true), so filter drafts too.
    return this.prisma.farmTour.findMany({
      where: { isActive: true, isDraft: false },
      orderBy: { date: 'asc' },
    });
  }

  /**
   * 取得即將舉行的體驗
   */
  async findUpcoming() {
    return this.prisma.farmTour.findMany({
      where: {
        isActive: true,
        isDraft: false,
        status: FarmTourStatus.upcoming,
        date: { gte: taiwanToday() },
      },
      orderBy: { date: 'asc' },
    });
  }

  /**
   * 取得單一農場體驗
   */
  async findOne(id: string) {
    const tour = await this.prisma.farmTour.findUnique({
      where: { id },
    });

    if (!tour) {
      throw new NotFoundException(`農場體驗不存在: ${id}`);
    }

    return tour;
  }

  /**
   * 取得單一農場體驗（公開 API）：下架或草稿一律視為不存在。
   * findOne 保留給後台與內部使用。
   */
  async findOnePublic(id: string) {
    // Never include bookings here: they carry customers' names, phones and notes.
    const tour = await this.prisma.farmTour.findUnique({
      where: { id, isActive: true, isDraft: false },
    });

    if (!tour) {
      throw new NotFoundException(`農場體驗不存在: ${id}`);
    }

    return tour;
  }

  /**
   * 取得所有體驗（管理員用）
   */
  async findAllAdmin() {
    return this.prisma.farmTour.findMany({
      include: { bookings: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ========================================
  // 命令方法（Command Operations）
  // ========================================

  /**
   * 建立草稿（用於新增時先取得 ID，讓圖片上傳可運作）
   */
  async createDraft() {
    return this.prisma.farmTour.create({
      data: {
        name: '未命名活動',
        description: '',
        date: new Date(),
        startTime: '',
        endTime: '',
        price: 0,
        maxParticipants: 20,
        location: '',
        type: 'tour',
        status: 'upcoming',
        isDraft: true,
      },
      include: { images: true },
    });
  }

  /**
   * 建立農場體驗
   */
  async create(dto: CreateFarmTourDto) {
    const data: Prisma.FarmTourCreateInput = {
      name: dto.name,
      description: dto.description,
      date: new Date(dto.date),
      startTime: dto.startTime,
      endTime: dto.endTime,
      price: dto.price,
      maxParticipants: dto.maxParticipants,
      location: dto.location,
      imageUrl: dto.imageUrl,
      status: dto.status as FarmTourStatus,
      type: dto.type as FarmTourType,
      tags: dto.tags || [],
      isActive: dto.isActive ?? true,
    };

    return this.prisma.farmTour.create({ data });
  }

  /**
   * 更新農場體驗
   */
  async update(id: string, dto: UpdateFarmTourDto) {
    const tour = await this.findOne(id);

    // Drafts start with these empty; publishing one would list a tour with no time or place
    if (dto.isDraft === false) {
      const merged = { ...tour, ...dto };
      if (!merged.startTime || !merged.endTime || !merged.location) {
        throw new BadRequestException('請先填寫時間與地點再發布');
      }
    }

    const data: Prisma.FarmTourUpdateInput = {};

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.date !== undefined) data.date = new Date(dto.date);
    if (dto.startTime !== undefined) data.startTime = dto.startTime;
    if (dto.endTime !== undefined) data.endTime = dto.endTime;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.maxParticipants !== undefined)
      data.maxParticipants = dto.maxParticipants;
    if (dto.location !== undefined) data.location = dto.location;
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.status !== undefined) data.status = dto.status as FarmTourStatus;
    if (dto.type !== undefined) data.type = dto.type as FarmTourType;
    if (dto.tags !== undefined) data.tags = dto.tags;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.isDraft !== undefined) data.isDraft = dto.isDraft;

    return this.prisma.farmTour.update({
      where: { id },
      data,
    });
  }

  /**
   * 刪除農場體驗
   */
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.farmTour.delete({ where: { id } });
    return { message: '農場體驗已刪除' };
  }

  // ========================================
  // 預約相關
  // ========================================

  /**
   * 建立預約
   */
  async createBooking(userId: string, dto: CreateBookingDto) {
    const tour = await this.findOne(dto.tourId);

    if (
      !tour.isActive ||
      tour.isDraft ||
      tour.status !== FarmTourStatus.upcoming
    ) {
      throw new BadRequestException('此行程目前不開放預約');
    }
    // Nothing moves status past "upcoming" when the date passes
    if (tour.date < taiwanToday()) {
      throw new BadRequestException('此行程已結束，無法預約');
    }

    const availableSpots = tour.maxParticipants - tour.currentParticipants;
    if (dto.participants > availableSpots) {
      throw new BadRequestException(
        `名額不足，目前剩餘 ${availableSpots} 個名額`,
      );
    }

    // 佔用名額並建立預約。The check above can be passed by two requests at once,
    // so increment first (this locks the row) and compare against the row's own
    // current maxParticipants — not the value read earlier, which an admin may have
    // lowered meanwhile. Throwing rolls the increment back.
    const booking = await this.prisma.$transaction(async (tx) => {
      const seats = await tx.farmTour.update({
        where: { id: dto.tourId },
        data: { currentParticipants: { increment: dto.participants } },
        select: { currentParticipants: true, maxParticipants: true },
      });
      if (seats.currentParticipants > seats.maxParticipants) {
        throw new BadRequestException('名額不足，請重新整理後再試');
      }

      return tx.farmTourBooking.create({
        data: {
          tourId: dto.tourId,
          userId,
          participants: dto.participants,
          contactName: dto.contactName,
          contactPhone: dto.contactPhone,
          notes: dto.notes,
        },
      });
    });

    // The admin bell is how staff learn about bookings. After the commit and
    // fire-and-forget: never blocks or fails the booking.
    this.notifications
      .createNewBookingNotification({
        bookingId: booking.id,
        tourId: tour.id,
        tourName: tour.name,
        tourDate: tour.date.toISOString().slice(0, 10),
        contactName: dto.contactName,
        participants: dto.participants,
      })
      .catch((err: Error) => {
        this.logger.warn(
          `New booking notification failed for ${booking.id}: ${err.message}`,
        );
      });

    return booking;
  }

  /**
   * 取得使用者預約
   */
  async getUserBookings(userId: string) {
    return this.prisma.farmTourBooking.findMany({
      where: { userId },
      include: { tour: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * 取消預約
   */
  async cancelBooking(userId: string, bookingId: string) {
    const booking = await this.prisma.farmTourBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('預約不存在');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('無權取消此預約');
    }

    // 取消預約並歸還名額。Conditional on the booking not being cancelled yet:
    // otherwise every repeated (or concurrent) cancel would decrement again.
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.farmTourBooking.updateMany({
        where: { id: bookingId, userId, status: { not: 'cancelled' } },
        data: { status: 'cancelled' },
      });
      if (count === 0) {
        throw new BadRequestException('此預約已取消');
      }

      await tx.farmTour.update({
        where: { id: booking.tourId },
        data: {
          currentParticipants: { decrement: booking.participants },
        },
      });
    });

    return { message: '預約已取消' };
  }

  // ========================================
  // 圖片管理方法（Image Operations）
  // ========================================

  /**
   * 取得簽名上傳 URL（讓前端直傳到 Supabase Storage）
   */
  async getUploadUrl(farmTourId: string, fileName: string) {
    // 確認農場體驗存在
    await this.findOne(farmTourId);

    // 生成唯一檔名，避免覆蓋
    const ext = imageExtension(fileName);
    const uniqueFileName = `${uuidv4()}.${ext}`;
    const filePath = `${farmTourId}/${uniqueFileName}`;

    const { signedUrl, path } = await this.supabase.createSignedUploadUrl(
      FARM_TOUR_IMAGES_BUCKET,
      filePath,
    );

    // 取得公開 URL
    const publicUrl = this.supabase.getPublicUrl(FARM_TOUR_IMAGES_BUCKET, path);

    return {
      uploadUrl: signedUrl,
      filePath: path,
      publicUrl,
    };
  }

  /**
   * 新增農場體驗圖片記錄
   */
  async addImage(farmTourId: string, dto: CreateFarmTourImageDto) {
    // 確認農場體驗存在
    await this.findOne(farmTourId);

    // 如果沒有指定 displayPosition，放到最後
    if (dto.displayPosition === undefined) {
      const maxPosition = await this.prisma.farmTourImage.aggregate({
        where: { farmTourId },
        _max: { displayPosition: true },
      });
      dto.displayPosition = (maxPosition._max.displayPosition ?? -1) + 1;
    }

    return this.prisma.farmTourImage.create({
      data: {
        farmTourId,
        storageUrl: dto.storageUrl,
        filePath: dto.filePath,
        altText: dto.altText,
        displayPosition: dto.displayPosition,
        size: dto.size || 'medium',
      },
    });
  }

  /**
   * 更新農場體驗圖片
   */
  async updateImage(
    farmTourId: string,
    imageId: string,
    dto: UpdateFarmTourImageDto,
  ) {
    // 確認圖片存在
    const image = await this.prisma.farmTourImage.findFirst({
      where: { id: imageId, farmTourId },
    });

    if (!image) {
      throw new NotFoundException(`圖片不存在: ${imageId}`);
    }

    return this.prisma.farmTourImage.update({
      where: { id: imageId },
      data: dto,
    });
  }

  /**
   * 刪除農場體驗圖片
   */
  async removeImage(farmTourId: string, imageId: string) {
    // 確認圖片存在並取得檔案路徑
    const image = await this.prisma.farmTourImage.findFirst({
      where: { id: imageId, farmTourId },
    });

    if (!image) {
      throw new NotFoundException(`圖片不存在: ${imageId}`);
    }

    // 從 Supabase Storage 刪除檔案
    try {
      await this.supabase.deleteFile(FARM_TOUR_IMAGES_BUCKET, image.filePath);
    } catch (error) {
      // 檔案可能不存在，記錄但不阻止刪除記錄
      this.logger.warn(
        `Failed to delete file from storage: ${image.filePath}: ${String(error)}`,
      );
    }

    // 刪除資料庫記錄
    await this.prisma.farmTourImage.delete({
      where: { id: imageId },
    });

    return { message: '圖片已刪除' };
  }

  /**
   * 重新排序圖片
   */
  async reorderImages(farmTourId: string, imageIds: string[]) {
    // 確認農場體驗存在
    await this.findOne(farmTourId);

    // 批次更新排序
    const updates = imageIds.map((id, index) =>
      this.prisma.farmTourImage.updateMany({
        where: { id, farmTourId },
        data: { displayPosition: index },
      }),
    );

    await this.prisma.$transaction(updates);

    // 回傳更新後的圖片列表
    return this.prisma.farmTourImage.findMany({
      where: { farmTourId },
      orderBy: { displayPosition: 'asc' },
    });
  }

  /**
   * 取得農場體驗的所有圖片
   */
  async getImages(farmTourId: string) {
    // 確認農場體驗存在
    await this.findOne(farmTourId);

    return this.prisma.farmTourImage.findMany({
      where: { farmTourId },
      orderBy: { displayPosition: 'asc' },
    });
  }
}
