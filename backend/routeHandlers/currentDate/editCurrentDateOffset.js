import CurrentDateOffsetDao from "../../dao/currentDateOffsetDao.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";

export default async function editCurrentDateOffset(req, res) {
  const [isValid, hour, day, month, year] = requestIsValid(req);
  if (!isValid) return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);

  // 1. Get the current date offset
  const currentOffsetResult = await CurrentDateOffsetDao.getCurrentDateOffset();
  if (!currentOffsetResult.success)
    return Result.failure(res, currentOffsetResult.code, currentOffsetResult.message);

  /*
    2. Update the old offset with the new offset to get the final offset.
    The new offset in the req.body is the desired offset from the current date retrieved from the SAM.
    The old offset stored in the database is the current offset from the actual system time.
    We need to combine these two offsets to get the updated offset to store in the database.

    For example, assume current system time is Oct 19, 2025 10:00 AM.
    old_offset = { hour: 0, day: 1, month: 0, year: 0 }, then the adjusted time is Oct 20, 2025 10:00 AM.
    If req.body.newOffset = { hour: 0, day: 3, month: 0, year: 0 }, then the final adjusted time is Oct 23, 2025 10:00 AM,
    which means we need to update the offset to { hour: 0, day: 4, month: 0, year: 0 }.
  */
  const oldOffset = currentOffsetResult.data;
  const hourOffset = hour + oldOffset.hour;
  const dayOffset = day + oldOffset.day;
  const monthOffset = month + oldOffset.month;
  const yearOffset = year + oldOffset.year;

  // 3. Update the offset in the database
  const updateResult = await CurrentDateOffsetDao.editCurrentDateOffset({
    hour: hourOffset,
    day: dayOffset,
    month: monthOffset,
    year: yearOffset,
  });
  if (updateResult.success) return Result.success(res, 200, ShareMessages.SUCCESS);
  return Result.failure(res, updateResult.code, updateResult.message);
}

function requestIsValid(req) {
  const { hour, day, month, year } = req.body.newOffset;

  let isValid = true;
  if (typeof hour !== "number" || hour > 23) isValid = false;
  if (typeof day !== "number" || day > 31) isValid = false;
  if (typeof month !== "number" || month > 11) isValid = false;
  if (typeof year !== "number") isValid = false;
  return [
    isValid,
    Number.parseInt(hour),
    Number.parseInt(day),
    Number.parseInt(month),
    Number.parseInt(year),
  ];
}
