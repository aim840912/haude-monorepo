import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsOptional,
  IsBoolean,
  IsDateString,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { DiscountType } from '@prisma/client';

/** Whole days only: validity is checked by calendar day, so a time of day would be misread */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export class CreateDiscountDto {
  @IsString()
  @IsNotEmpty()
  code: string; // 折扣碼（會自動轉大寫）

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(DiscountType)
  discountType: DiscountType;

  @IsInt()
  @Min(1)
  discountValue: number; // 百分比(1-100) 或 固定金額

  // null in the fields below clears the restriction
  @IsInt()
  @IsOptional()
  @Min(0)
  minOrderAmount?: number | null; // 最低訂單金額

  @IsInt()
  @IsOptional()
  @Min(0)
  maxDiscount?: number | null; // 最高折扣金額（百分比折扣用）

  @IsInt()
  @IsOptional()
  @Min(1)
  usageLimit?: number | null; // 總使用次數限制

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(10)
  perUserLimit?: number; // 每人使用次數

  @IsDateString()
  @Matches(DATE_ONLY, { message: '日期格式須為 YYYY-MM-DD' })
  @IsOptional()
  startDate?: string | null;

  @IsDateString()
  @Matches(DATE_ONLY, { message: '日期格式須為 YYYY-MM-DD' })
  @IsOptional()
  endDate?: string | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
