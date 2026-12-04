import CurrentDateOffsetDao from '../../dao/currentDateOffsetDao.js';
import Result from '../../models/result.js';
import ShareMessages from '../../models/shareMessages.js';

export default async function getCurrentDate(req, res) {
  // 1. Get the current date offset
  const currentOffsetResult = await CurrentDateOffsetDao.getCurrentDateOffset();
  if (!currentOffsetResult.success) 
    return Result.failure(res, currentOffsetResult.code, currentOffsetResult.message);

  // 2. Calculate the current date with the offset
  const now = new Date();
  const offset = currentOffsetResult.data;
  const adjustedDate = new Date(
    now.getFullYear() + offset.year,
    now.getMonth() + offset.month,
    now.getDate() + offset.day,
    now.getHours() + offset.hour,
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  );

  // 3. Return the adjusted date
  return Result.success(res, 200, ShareMessages.SUCCESS, adjustedDate);
}
