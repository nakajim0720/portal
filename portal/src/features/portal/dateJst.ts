const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

function formatPartsToJstIsoWithOffset(date: Date): string {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const yyyy = jst.getUTCFullYear();
  const mm = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(jst.getUTCDate()).padStart(2, '0');
  const hh = String(jst.getUTCHours()).padStart(2, '0');
  const min = String(jst.getUTCMinutes()).padStart(2, '0');
  const ss = String(jst.getUTCSeconds()).padStart(2, '0');
  const ms = String(jst.getUTCMilliseconds()).padStart(3, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}.${ms}+09:00`;
}

export function getNowJstIso(): string {
  return formatPartsToJstIsoWithOffset(new Date());
}

export function toJstDate(value: string): Date | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    return new Date(Date.UTC(year, month, day, 0, 0, 0));
  }

  // タイムゾーン指定なしのローカル日時文字列（YYYY-MM-DDTHH:mm[:ss]）はJSTとして扱う
  const localDatetimeMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    trimmed
  );
  if (localDatetimeMatch) {
    const year = Number(localDatetimeMatch[1]);
    const month = Number(localDatetimeMatch[2]) - 1;
    const day = Number(localDatetimeMatch[3]);
    const hour = Number(localDatetimeMatch[4]);
    const minute = Number(localDatetimeMatch[5]);
    const second = Number(localDatetimeMatch[6] || '0');
    return new Date(Date.UTC(year, month, day, hour, minute, second));
  }

  // 'Z' や '+09:00' などのタイムゾーン指定付き文字列は一度UTC/エポックへ解決してからJST(+9h)へ変換
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(parsed.getTime() + JST_OFFSET_MS);
}

export function formatDateTimeJst(value: string, options?: { isAllDay?: boolean }): string {
  if (!value) {
    return '';
  }
  const trimmed = value.trim();
  if (options?.isAllDay || /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const key = getJstDateKey(trimmed);
    return key ? `${key.replace(/-/g, '/')}（終日）` : trimmed;
  }
  const jst = toJstDate(trimmed);
  if (!jst) {
    return trimmed;
  }
  const yyyy = jst.getUTCFullYear();
  const mm = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(jst.getUTCDate()).padStart(2, '0');
  const hh = String(jst.getUTCHours()).padStart(2, '0');
  const min = String(jst.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
}

export function formatScheduleRangeJst(
  startDate: string,
  endDate?: string,
  isAllDay?: boolean
): string {
  if (!startDate) return '';
  if (isAllDay) {
    const startKey = getJstDateKey(startDate);
    const endKey = endDate ? getJstDateKey(endDate) : '';
    if (!startKey) return startDate;
    if (!endKey || startKey === endKey) {
      return `${startKey.replace(/-/g, '/')}（終日）`;
    }
    return `${startKey.replace(/-/g, '/')} 〜 ${endKey.replace(/-/g, '/')}（終日）`;
  }

  const startFormatted = formatDateTimeJst(startDate);
  if (!endDate) {
    return startFormatted;
  }

  const startKey = getJstDateKey(startDate);
  const endKey = getJstDateKey(endDate);
  const endFormatted = formatDateTimeJst(endDate);

  if (startKey && endKey && startKey === endKey && endFormatted.length >= 16) {
    return `${startFormatted} 〜 ${endFormatted.slice(11, 16)}`;
  }
  return `${startFormatted} 〜 ${endFormatted}`;
}

export function addMinutesToDatetimeLocal(datetimeLocal: string, minutesToAdd: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(datetimeLocal.trim());
  if (!match) return '';
  const dt = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]) + minutesToAdd
  );
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function toDateInputValue(value: string): string {
  if (!value) return '';
  const key = getJstDateKey(value);
  return key || value.slice(0, 10);
}

export function toDatetimeLocalValue(value: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(trimmed);
  if (match) return match[1];
  const dateOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(trimmed);
  if (dateOnly) return `${dateOnly[1]}T09:00`;
  const jst = toJstDate(trimmed);
  if (!jst) return '';
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(jst.getUTCDate()).padStart(2, '0');
  const hh = String(jst.getUTCHours()).padStart(2, '0');
  const mm = String(jst.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function getJstDateKey(value: string): string {
  const jst = toJstDate(value);
  if (!jst) {
    return '';
  }
  const yyyy = jst.getUTCFullYear();
  const mm = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(jst.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getJstBirthdayMonthDay(birthday: string): string {
  if (!birthday) {
    return '';
  }
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday.trim());
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[2]}-${dateOnlyMatch[3]}`;
  }
  const jst = toJstDate(birthday);
  if (!jst) {
    return '';
  }
  const mm = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(jst.getUTCDate()).padStart(2, '0');
  return `${mm}-${dd}`;
}

export function getTodayJstDateKey(): string {
  return getNowJstIso().slice(0, 10);
}