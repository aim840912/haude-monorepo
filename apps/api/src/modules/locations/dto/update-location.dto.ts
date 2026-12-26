import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateLocationDto } from './create-location.dto';

export class UpdateLocationDto extends PartialType(CreateLocationDto) {
  // Saving a draft from the admin panel sends false to turn it into a real entry
  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;
}
