export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(str, n) {
  const d = parseDate(str);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function todayStr() {
  return toDateStr(new Date());
}

export function weekdayOf(str) {
  return parseDate(str).getDay();
}

export function fmtDate(str) {
  if (!str) return '';
  const d = parseDate(str);
  return `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[d.getDay()]}）`;
}

// 某天已滿的時段
export function fullSlotsOf(str, { closedSlots = {} }) {
  return closedSlots[str] || [];
}

// 整天不開放預約的日子種類：公休／進修／教學（月曆上顯示的字）
export const DAY_TYPES = {
  off: { label: '公休', short: '休' },
  study: { label: '進修日', short: '進修' },
  teach: { label: '教學日', short: '教學' },
};

// 某天是哪一種：'off' 公休（含每週固定公休）、'study' 進修、'teach' 教學、'full' 時段全滿、null 可預約
export function dayTypeOf(str, settings) {
  const { closedDates = [], closedWeekdays = [], studyDates = [], teachDates = [], timeSlots = [] } = settings;
  if (studyDates.includes(str)) return 'study';
  if (teachDates.includes(str)) return 'teach';
  if (closedDates.includes(str) || closedWeekdays.includes(weekdayOf(str))) return 'off';
  const full = fullSlotsOf(str, settings);
  return timeSlots.length > 0 && timeSlots.every((t) => full.includes(t)) ? 'full' : null;
}

// 某天是否整天不開放（公休、進修、教學，或當天時段全滿）
export function isClosedDay(str, settings) {
  return dayTypeOf(str, settings) !== null;
}

// 月曆格子上的小字
export function dayTypeShort(type) {
  return type === 'full' ? '滿' : DAY_TYPES[type] ? DAY_TYPES[type].short : '';
}

// 目前開放到哪一天：每月 openDay 號起開放到下個月底，之前只到本月底（0 = 一律開放到下個月底）
export function lastOpenDate(openDay) {
  const now = new Date();
  const months = !openDay || now.getDate() >= openDay ? 2 : 1;
  return toDateStr(new Date(now.getFullYear(), now.getMonth() + months, 0));
}

// 列出 from～to 之間還有空檔的日子，一天一行：「12/27（日）15:00、16:00」
// 公休／進修／教學日與已滿時段會跳過；今天只列還沒過的時段
export function freeSlotsText(settings, from, to) {
  const now = new Date();
  const today = toDateStr(now);
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const slots = [...(settings.timeSlots || [])].sort();
  const lines = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (d < today || dayTypeOf(d, settings) !== null) continue;
    const full = fullSlotsOf(d, settings);
    const free = slots.filter((t) => !full.includes(t) && (d !== today || t > nowTime));
    if (free.length) lines.push(`${fmtDate(d)}${free.join('、')}`);
  }
  return lines.join('\n');
}
