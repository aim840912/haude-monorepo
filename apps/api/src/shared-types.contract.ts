/**
 * Compile-time check that the database, the DTOs and @haude/types list the same
 * fields. Nothing here runs: when `pnpm type-check` fails in this file, a field
 * was added, renamed or retyped in one place and not in the others.
 */
import type {
  FarmTour as FarmTourRow,
  FarmTourBooking as FarmTourBookingRow,
  FarmTourImage as FarmTourImageRow,
  Location as LocationRow,
  LocationImage as LocationImageRow,
  Prisma,
  Schedule as ScheduleRow,
} from '@prisma/client';
import type * as Shared from '@haude/types';
import type {
  CreateBookingDto,
  CreateFarmTourDto,
  UpdateFarmTourDto,
} from './modules/farm-tours/dto';
import type {
  CreateLocationDto,
  UpdateLocationDto,
} from './modules/locations/dto';
import type {
  CreateScheduleDto,
  UpdateScheduleDto,
} from './modules/schedules/dto';
import type {
  CreateProductDto,
  UpdateProductDto,
} from './modules/products/dto';

type Assert<T extends true> = T;

type SameKeys<A, B> = [keyof A, keyof B] extends [keyof B, keyof A]
  ? true
  : false;

/** What a row looks like after JSON: dates and decimals become strings */
type Wire<Row> = {
  [K in keyof Row]:
    | (Date extends Row[K] ? string : never)
    | (Prisma.Decimal extends Row[K] ? string : never)
    | Exclude<Row[K], Date | Prisma.Decimal>;
};

type MatchesRow<Row, Type> =
  SameKeys<Row, Type> extends true
    ? Wire<Row> extends Type
      ? true
      : false
    : false;

export type Contracts = [
  Assert<MatchesRow<FarmTourRow, Omit<Shared.FarmTour, 'images'>>>,
  Assert<MatchesRow<FarmTourImageRow, Shared.FarmTourImage>>,
  Assert<MatchesRow<FarmTourBookingRow, Shared.FarmTourBooking>>,
  Assert<MatchesRow<LocationRow, Omit<Shared.Location, 'images'>>>,
  Assert<MatchesRow<LocationImageRow, Shared.LocationImage>>,
  Assert<MatchesRow<ScheduleRow, Shared.Schedule>>,

  Assert<SameKeys<CreateFarmTourDto, Shared.CreateFarmTourData>>,
  Assert<SameKeys<UpdateFarmTourDto, Shared.UpdateFarmTourData>>,
  Assert<SameKeys<CreateBookingDto, Shared.CreateFarmTourBookingData>>,
  Assert<SameKeys<CreateLocationDto, Shared.CreateLocationData>>,
  Assert<SameKeys<UpdateLocationDto, Shared.UpdateLocationData>>,
  Assert<SameKeys<CreateScheduleDto, Shared.CreateScheduleData>>,
  Assert<SameKeys<UpdateScheduleDto, Shared.UpdateScheduleData>>,
  Assert<SameKeys<CreateProductDto, Shared.CreateProductData>>,
  Assert<SameKeys<UpdateProductDto, Shared.UpdateProductData>>,
];
