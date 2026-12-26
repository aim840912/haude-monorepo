import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateDiscountDto } from './update-discount.dto';

const errorsFor = (endDate: unknown) =>
  validate(plainToInstance(UpdateDiscountDto, { endDate }));

describe('折扣碼日期欄位', () => {
  it.each(['2026-12-31', null])('接受 %s', async (value) => {
    expect(await errorsFor(value)).toHaveLength(0);
  });

  it.each(['2026-12-31T09:00:00Z', '2026-13-01', ''])(
    '拒絕 "%s"',
    async (value) => {
      expect(await errorsFor(value)).not.toHaveLength(0);
    },
  );
});
