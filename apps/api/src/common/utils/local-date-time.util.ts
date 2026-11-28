import { BadRequestException } from "@nestjs/common";
import { Temporal } from "@js-temporal/polyfill";

export function localDateTimeToDate(
  value: string,
  timeZone: string,
  label: string,
): Date {
  try {
    const local = Temporal.PlainDateTime.from(value, { overflow: "reject" });
    const zoned = local.toZonedDateTime(timeZone, { disambiguation: "reject" });
    return new Date(zoned.epochMilliseconds);
  } catch {
    throw new BadRequestException(
      `${label}: the date or time is invalid, or falls in a skipped or repeated daylight-saving hour. Choose another time.`,
    );
  }
}
