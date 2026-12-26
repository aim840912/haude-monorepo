import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateFarmTourDto } from './create-farm-tour.dto';

export class UpdateFarmTourDto extends PartialType(CreateFarmTourDto) {
  // Saving a draft from the admin panel sends false to turn it into a real entry
  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;
}
