// 中国民用日期；不读取本机时区、不请求网络。
(function () {
  'use strict';

  // 香港天文台公历与农历日期对照表，年份替换示例中的 2026：
  // https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T2026c.txt
  // 2000–2100；1999 用于跨年。每行：24 节气日号（逐位 36 进制）、
  // 春节公历月日、闰几月（0 无闰月）、自正月起含闰月的大月位图（低位先）。
  const years = {
    1999: ['6k4j6l5k6l6m7n8n8n9o8n7m', 216, 0, 1865],
    2000: ['6l4j5k4k5l5l7m7n7n8n7m7l', 205, 0, 1683],
    2001: ['5k4i5k5k5l5l7n7n7n8n7m7m', 124, 4, 5419],
    2002: ['5k4j6l5k6l6l7n8n8n8n7m7m', 212, 0, 1323],
    2003: ['6k4j6l5k6l6m7n8n8n9o8n7m', 201, 0, 2651],
    2004: ['6l4j5k4k5l5l7m7n7n8n7m7l', 122, 2, 5466],
    2005: ['5k4i5k5k5l5l7n7n7n8n7m7m', 209, 0, 1386],
    2006: ['5k4j6l5k5l6l7n7n8n8n7m7m', 129, 7, 6997],
    2007: ['6k4j6l5k6l6m7n8n8n9o8n7m', 218, 0, 2980],
    2008: ['6l4j5k4k5l5l7m7n7m8n7m7l', 207, 0, 2889],
    2009: ['5k4i5k4k5l5l7n7n7n8n7m7m', 126, 5, 6803],
    2010: ['5k4j6l5k5l6l7n7n8n8n7m7m', 214, 0, 2709],
    2011: ['6k4j6l5k6l6m7n8n8n8o8n7m', 203, 0, 1325],
    2012: ['6l4j5k4k5k5l7m7n7m8n7m7l', 123, 4, 2733],
    2013: ['5k4i5k4k5l5l7m7n7n8n7m7m', 210, 0, 2741],
    2014: ['5k4j6l5k5l6l7n7n8n8n7m7m', 131, 9, 5546],
    2015: ['6k4j6l5k6l6m7n8n8n8o8m7m', 219, 0, 1490],
    2016: ['6k4j5k4j5k5l7m7n7m8n7m7l', 208, 0, 3493],
    2017: ['5k3i5k4k5l5l7m7n7n8n7m7m', 128, 6, 7498],
    2018: ['5k4j5l5k5l6l7n7n8n8n7m7m', 216, 0, 3402],
    2019: ['5k4j6l5k6l6l7n8n8n8o8m7m', 205, 0, 3221],
    2020: ['6k4j5k4j5k5l6m7m7m8n7m7l', 125, 4, 5422],
    2021: ['5k3i5k4k5l5l7m7n7n8n7m7l', 212, 0, 1366],
    2022: ['5k4j5k5k5l6l7n7n7n8n7m7m', 201, 0, 2741],
    2023: ['5k4j6l5k6l6l7n8n8n8o8m7m', 122, 2, 5554],
    2024: ['6k4j5k4j5k5l6m7m7m8n7m6l', 210, 0, 1746],
    2025: ['5k3i5k4k5l5l7m7n7n8n7m7l', 129, 6, 3749],
    2026: ['5k4i5k5k5l5l7n7n7n8n7m7m', 217, 0, 1829],
    2027: ['5k4j6l5k6l6l7n8n8n8n7m7m', 206, 0, 1611],
    2028: ['6k4j5k4j5k5l6m7m7m8n7m6l', 126, 5, 3223],
    2029: ['5k3i5k4k5l5l7m7n7n8n7m7l', 213, 0, 3243],
    2030: ['5k4i5k5k5l5l7n7n7n8n7m7m', 203, 0, 1370],
    2031: ['5k4j6l5k6l6l7n8n8n8n7m7m', 123, 3, 2774],
    2032: ['6k4j5k4j5k5l6m7m7m8n7m6l', 211, 0, 2921],
    2033: ['5k3i5k4k5l5l7m7n7n8n7m7l', 131, 11, 5970],
    2034: ['5k4i5k5k5l5l7n7n7n8n7m7m', 219, 0, 2898],
    2035: ['5k4j6l5k5l6l7n7n8n8n7m7m', 208, 0, 2853],
    2036: ['6k4j5k4j5k5l6m7m7m8n7m6l', 128, 6, 6731],
    2037: ['5k3i5k4k5l5l7m7n7n8n7m7l', 215, 0, 2635],
    2038: ['5k4i5k5k5l5l7n7n7n8n7m7m', 204, 0, 1195],
    2039: ['5k4j6l5k5l6l7n7n8n8n7m7m', 124, 5, 1371],
    2040: ['6k4j5k4j5k5l6m7m7m8n7m6l', 212, 0, 1453],
    2041: ['5k3i5k4k5k5l7m7n7m8n7m7l', 201, 0, 2922],
    2042: ['5k4i5k4k5l5l7n7n7n8n7m7m', 122, 2, 6994],
    2043: ['5k4j6l5k5l6l7n7n8n8n7m7m', 210, 0, 3474],
    2044: ['6k4j5k4j5k5l6m7m7m7n7m6l', 130, 7, 7461],
    2045: ['5k3i5k4j5k5l7m7n7m8n7m7l', 217, 0, 3365],
    2046: ['5k4i5k4k5l5l7m7n7n8n7m7m', 206, 0, 2645],
    2047: ['5k4j6l5k5l6l7n7n8n8n7m7m', 126, 5, 5293],
    2048: ['6k4j5k4j5k5k6m7m7m7n7l6l', 214, 0, 1206],
    2049: ['5j3i5k4j5k5l6m7m7m8n7m7l', 202, 0, 1461],
    2050: ['5k3i5k4k5l5l7m7n7n8n7m7m', 123, 3, 3498],
    2051: ['5k4j5k5k5l6l7n7n7n8n7m7m', 211, 0, 3785],
    2052: ['5k4j5k4j5k5k6m7m7m7n7l6l', 201, 8, 7826],
    2053: ['5j3i5k4j5k5l6m7m7m8n7m7l', 219, 0, 3730],
    2054: ['5k3i5k4k5l5l7m7n7n8n7m7m', 208, 0, 3366],
    2055: ['5k4j5k5k5l5l7n7n7n8n7m7m', 128, 6, 2646],
    2056: ['5k4j5k4j5k5k6m7m7m7n7l6l', 215, 0, 2647],
    2057: ['5j3i5k4j5k5l6m7m7m8n7m6l', 204, 0, 1366],
    2058: ['5k3i5k4k5l5l7m7n7n8n7m7l', 124, 4, 1749],
    2059: ['5k4j5k5k5l5l7n7n7n8n7m7m', 212, 0, 1877],
    2060: ['5k4j5k4j5k5k6m7m7m7m6l6l', 202, 0, 1865],
    2061: ['5j3i5k4j5k5l6m7m7m8n7m6l', 121, 3, 3731],
    2062: ['5k3i5k4k5l5l7m7n7n8n7m7l', 209, 0, 1683],
    2063: ['5k4i5k5k5l5l7n7n7n8n7m7m', 129, 7, 5419],
    2064: ['5k4j5k4j5k5k6m7m7m7m6l6l', 217, 0, 1323],
    2065: ['5j3i5k4j5k5l6m7m7m8n7m6l', 205, 0, 2651],
    2066: ['5k3i5k4k5l5l7m7n7n8n7m7l', 126, 5, 5466],
    2067: ['5k4i5k5k5l5l7n7n7n8n7m7m', 214, 0, 1386],
    2068: ['5k4j5k4j4k5k6m6m7m7m6l6l', 203, 0, 2917],
    2069: ['5j3i5k4j5k5l6m7m7m8n7m6l', 123, 4, 5962],
    2070: ['5k3i5k4k5k5l7m7n7m8n7m7l', 211, 0, 2890],
    2071: ['5k4i5k5k5l5l7n7n7n8n7m7m', 131, 8, 6805],
    2072: ['5k4j5k4j4k5k6m6m7m7m6l6l', 219, 0, 2709],
    2073: ['5j3i5k4j5k5l6m7m7m7n7m6l', 207, 0, 1325],
    2074: ['5k3i5k4k5k5l7m7n7m8n7m7l', 127, 6, 2733],
    2075: ['5k4i5k4k5l5l7m7n7n8n7m7m', 215, 0, 2741],
    2076: ['5k4j5k4j4k5k6m6m7m7m6l6l', 205, 0, 1450],
    2077: ['5j3i5k4j5k5l6m7m7m7n7m6l', 124, 4, 2981],
    2078: ['5k3i5k4j5k5l6m7n7m8n7m7l', 212, 0, 3493],
    2079: ['5k4i5k4k5l5l7m7n7n8n7m7m', 202, 0, 3402],
    2080: ['5k4j5k4j4k5k6m6m7m7m6l6l', 122, 3, 7317],
    2081: ['5j3i5k4j5k5k6m7m7m7n7l6l', 209, 0, 3222],
    2082: ['5k3i5k4j5k5l6m7m7m8n7m7l', 129, 7, 6478],
    2083: ['5k3i5k4k5l5l7m7n7n8n7m7m', 217, 0, 1366],
    2084: ['5k4j4j4j4k5k6m6m6m7m6l6l', 206, 0, 2741],
    2085: ['4j3i5k4j5k5k6m7m7m7n7l6l', 126, 5, 5554],
    2086: ['5j3i5k4j5k5l6m7m7m8n7m7l', 214, 0, 1746],
    2087: ['5k3i5k4k5l5l7m7n7n8n7m7m', 203, 0, 3749],
    2088: ['5k4j4j4j4k4k6m6m6m7m6l6l', 124, 4, 3658],
    2089: ['4j3i5k4j5k5k6m7m7m7n7l6l', 210, 0, 1675],
    2090: ['5j3i5k4j5k5l6m7m7m8n7m6l', 130, 8, 3223],
    2091: ['5k3i5k4k5l5l7m7n7n8n7m7l', 218, 0, 1195],
    2092: ['5k4j4j4j4k4k6m6m6m7m6l6l', 207, 0, 1371],
    2093: ['4j3i5k4j5k5k6m7m7m7m6l6l', 127, 6, 2774],
    2094: ['5j3i5k4j5k5l6m7m7m8n7m6l', 215, 0, 2922],
    2095: ['5k3i5k4k5l5l7m7n7n8n7m7l', 205, 0, 1874],
    2096: ['5k4i4j4j4k4k6m6m6m7m6l6l', 125, 4, 5925],
    2097: ['4j3i5k4j5k5k6m6m7m7m6l6l', 212, 0, 2885],
    2098: ['5j3i5k4j5k5l6m7m7m8n7m6l', 201, 0, 2699],
    2099: ['5k3i5k4k5l5l7m7n7n8n7m7l', 121, 2, 5275],
    2100: ['5k4i5k5k5l5l7n7n7n8n7m7m', 209, 0, 1195],
  };

  const terms = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const symbols = Array.from('❄⛄🌱🌧🐛🌷🌿🍃🌳🌾🌾☀🍉🍧🍂🍇💧🌾🍁🍁🧣🌨❄🥟');

  // 民族节日采用注明地区或常见的传统日期，不表示各地统一放假日期。
  const solar = {
    101: ['元旦', '🎉'], 110: ['中国人民警察节', '👮', 'winter', 2021],
    202: ['世界湿地日', '🦢', 'winter'], 214: ['情人节', '💌'],
    303: ['全国爱耳日', '👂', 'spring'], 305: ['学雷锋纪念日', '🤝', 'spring'],
    308: ['国际妇女节', '🌷'], 312: ['植树节', '🌱', 'spring'],
    314: ['国际数学日', '📐', 'spring', 2020], 315: ['国际消费者权益日', '⚖️', 'spring'],
    320: ['国际幸福日', '😊', 'spring', 2013], 321: ['诺鲁孜节', '🌱', 'spring'],
    322: ['世界水日', '💧', 'spring'], 323: ['世界气象日', '🌤️', 'spring'],
    401: ['愚人节', '🤹'], 407: ['世界卫生日', '🩺', 'spring'],
    413: ['西双版纳傣族泼水节', '💦'], 414: ['西双版纳傣族泼水节', '💦'],
    415: ['西双版纳傣族泼水节', '💦'], 422: ['世界地球日', '🌏', 'spring'],
    423: ['世界读书日', '📚', 'spring'], 424: ['中国航天日', '🚀', 'spring', 2016],
    426: ['世界知识产权日', '💡', 'spring', 2001],
    501: ['国际劳动节', '🛠️'], 504: ['五四青年节', '🌱'], 508: ['世界红十字日', '🩺', 'spring'],
    512: ['国际护士节', '🩺', 'spring'], 515: ['国际家庭日', '🏡', 'spring'],
    518: ['国际博物馆日', '🏛️', 'spring'], 519: ['中国旅游日', '🗺️', 'spring', 2011],
    520: ['网络情人节', '💕'], 521: ['国际茶日', '🍵', 'summer', 2020],
    601: ['国际儿童节', '🎈'], 605: ['世界环境日', '🌳', 'summer'],
    606: ['全国爱眼日', '👁️', 'summer'], 608: ['世界海洋日', '🌊', 'summer', 2009],
    614: ['世界献血者日', '🩸', 'summer', 2004], 626: ['国际禁毒日', '🌿', 'summer'],
    701: ['中国共产党成立纪念日', '🇨🇳'], 711: ['中国航海日', '⛵', 'summer', 2005],
    801: ['建军节', '🇨🇳'], 808: ['全民健身日', '🏃', 'summer', 2009],
    819: ['中国医师节', '🩺', 'summer', 2018], 903: ['中国人民抗日战争胜利纪念日', '🕊️', 'quiet'],
    910: ['教师节', '📚'], 921: ['国际和平日', '🕊️', 'autumn', 2002],
    927: ['世界旅游日', '🗺️', 'autumn'], 1001: ['国庆节', '🇨🇳'],
    1004: ['世界动物日', '🐾', 'autumn'], 1010: ['世界精神卫生日', '💚', 'autumn'],
    1013: ['中国少年先锋队建队日', '🚩', 'autumn'], 1016: ['世界粮食日', '🌾', 'autumn'],
    1024: ['程序员节', '💻'], 1031: ['万圣夜', '🎃'], 1101: ['万圣节', '🍬'],
    1108: ['中国记者节', '📰', 'autumn'], 1109: ['全国消防日', '🚒', 'autumn'],
    1111: ['双十一', '🛍️'],
    1202: ['全国交通安全日', '🚦', 'winter', 2012], 1204: ['国家宪法日', '📖', 'winter', 2014],
    1205: ['国际志愿者日', '🤝', 'winter'], 1220: ['澳门回归纪念日', '🪷'],
    1224: ['平安夜', '🔔', 'winter'], 1225: ['圣诞节', '🎄'], 1231: ['跨年夜', '🎆']
  };

  const lunar = {
    101: ['春节', '🧧'], 102: ['春节·正月初二', '🧧'], 103: ['春节·正月初三', '🧧'],
    104: ['春节·正月初四', '🏮'], 105: ['破五', '🧨'], 106: ['春节·正月初六', '🏮'], 107: ['人日', '🌱', 'spring'],
    115: ['元宵节', '🏮'], 125: ['填仓节', '🌾'], 202: ['龙抬头', '🐉'],
    212: ['花朝节', '🌸', 'spring'], 303: ['上巳节', '🌿', 'spring'],
    315: ['白族三月街', '🌺'], 408: ['浴佛节', '🪷', 'spring'],
    418: ['锡伯族西迁节', '🏹'], 505: ['端午节', '🐲'], 606: ['晒衣节', '☀️', 'summer'],
    624: ['彝族火把节', '🔥'], 625: ['白族火把节', '🔥'], 707: ['七夕节', '💞'],
    715: ['中元节', '🪷', 'quiet'], 815: ['中秋节', '🥮'], 909: ['重阳节', '🌼', 'autumn'],
    1001: ['寒衣节', '🍂', 'quiet'], 1015: ['下元节', '🪷', 'quiet'],
    1208: ['腊八节', '🥣', 'winter'], 1223: ['北方小年', '🏮'], 1224: ['南方小年', '🏮']
  };

  // 国务院针对特定事件的公告、通知，不能按月日循环。
  // 例如国办发明电〔2020〕12号：https://www.gov.cn/zhengce/content/2020-04/03/content_5498474.htm
  const mourning = {
    '2008-05-19': '汶川地震全国哀悼日', '2008-05-20': '汶川地震全国哀悼日',
    '2008-05-21': '汶川地震全国哀悼日', '2010-04-21': '玉树地震全国哀悼日',
    '2010-08-15': '舟曲特大山洪泥石流全国哀悼日', '2020-04-04': '新冠肺炎疫情全国性哀悼日'
  };

  function lunarKey(year, time) {
    const start = y => Date.UTC(y, Math.floor(years[y][1] / 100) - 1, years[y][1] % 100);
    if (time < start(year)) year--;
    const [, , leap, mask] = years[year];
    let days = (time - start(year)) / 86400000;
    for (let i = 0; i < (leap ? 13 : 12); i++) {
      const length = 29 + ((mask >> i) & 1);
      if (days < length) {
        if (leap && i === leap) return 0; // 闰月不重复过节
        return (leap && i > leap ? i : i + 1) * 100 + days + 1;
      }
      days -= length;
    }
    return 0;
  }

  // Gregorian computus (Meeus/Jones/Butcher)，返回月 * 100 + 日。
  function easter(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return Math.floor(n / 31) * 100 + n % 31 + 1;
  }

  window.sproutCalendar = function (date, overrides) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const time = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return null;
    if (overrides && Object.prototype.hasOwnProperty.call(overrides, date)) {
      const value = overrides[date];
      if (value === false || value === null) return null;
      const custom = typeof value === 'string' ? { name: value } : value;
      if (custom && typeof custom.name === 'string' && custom.name.trim()) {
        const name = custom.name.trim(), mood = custom.mood || 'memorial';
        return { name, mood, icon: custom.icon || (mood === 'memorial' ? '🕯️' : '🌿'), names: [name] };
      }
    }

    const [year, month, day] = date.split('-').map(Number);
    const md = month * 100 + day, weekday = new Date(time).getUTCDay(), week = Math.ceil(day / 7);
    const events = [];
    function add(name, icon, mood = 'festive', since = 0) {
      if (year >= since) events.push({ name, icon, mood });
    }
    // 2014 年全国人大常委会分别设立的公祭日、纪念日，不称为全国哀悼日。
    if (mourning[date]) add(mourning[date], '🕯️', 'memorial');
    if (md === 1213) add('南京大屠杀死难者国家公祭日', '🕯️', 'memorial', 2014);
    if (md === 930) add('烈士纪念日', '🕯️', 'memorial', 2014);
    if (md === 512) add('全国防灾减灾日', '🕊️', 'quiet', 2009);
    if (md === 707) add('七七事变纪念日', '🕊️', 'quiet', 1938);
    if (md === 918) add('九一八事变纪念日', '🕊️', 'quiet', 1932);

    const majorSolar = [101, 501, 1001].includes(md);
    if (majorSolar) add(...solar[md]);
    if (weekday === 0 && month === 5 && week === 2) add('母亲节', '💐');
    if (weekday === 0 && month === 6 && week === 3) add('父亲节', '👔');
    if (year >= 2000 && year <= 2100) {
      const i = (month - 1) * 2 + (day > 15 ? 1 : 0);
      const isTerm = parseInt(years[year][0][i], 36) === day;
      if (isTerm && i === 6) add('清明节', '🌿', 'quiet');
      const lm = lunarKey(year, time);
      if (md < 300 && lunarKey(year, time + 86400000) === 101) add('除夕', '🧨');
      if (lunar[lm]) add(...lunar[lm]);
      if (lm === 303) {
        add('壮族三月三', '🎶');
        add('黎族苗族三月三', '🎶');
      }
      if (lm === 315) add('苗族姊妹节', '🌸');
      if (lm === 408) add('苗族四月八', '🥁');
      if (lm === 1001) add('羌年', '🔥');
      if (lm === 1013) add('满族颁金节', '🎶');
      if (isTerm && i !== 6) add(terms[i], symbols[i], seasons[Math.floor(((i + 22) % 24) / 6)]);
      if (isTerm && i === 17) add('中国农民丰收节', '🌾', 'autumn', 2018);
    }
    if (weekday === 0 && month === 5 && week === 3) add('全国助残日', '🤝', 'spring', 1991);
    if (weekday === 6 && month === 6 && week === 2) add('文化和自然遗产日', '🏛️', 'summer', 2017);
    if (weekday === 4 && month === 11 && week === 4) add('感恩节', '🍁', 'autumn');
    if (md === easter(year)) add('复活节', '🐰');
    if (solar[md] && !majorSolar) add(...solar[md]);
    if (md === 701) add('香港回归纪念日', '🌺', 'festive', 1997);
    if (md === 415) add('全民国家安全教育日', '🛡️', 'spring', 2016);
    if (md === 314) add('白色情人节', '🤍');
    if (md === 321) add('国际森林日', '🌳', 'spring', 2013);
    if (md === 1226) add('毛泽东诞辰纪念日', '🇨🇳', 'winter', 1894);
    if (md === 1226) add('节礼日', '🎁', 'winter');
    if (md === 1025) add('台湾光复纪念日', '🇨🇳', 'quiet', 2025);
    if (md === 429) add('世界舞蹈日', '🩰', 'spring', 1982);
    if (md === 531) add('世界无烟日', '🌿', 'spring', 1989);
    if (md === 621) add('世界音乐日', '🎵', 'summer', 1982);
    if (md === 625) add('全国土地日', '🌾', 'summer', 1991);
    if (md === 815) add('全国生态日', '🌳', 'summer', 2023);
    if (md === 909) add('99 公益日', '💚', 'autumn', 2015);
    if (md === 920) add('全国爱牙日', '🦷', 'autumn', 1989);
    if (md === 1017) add('国际消除贫困日', '🌾', 'autumn', 1993);
    if (md === 1120) add('世界儿童日', '🧸', 'autumn');
    if (md === 1201) add('世界艾滋病日', '🎗️', 'winter', 1988);
    if (md === 1203) add('国际残疾人日', '🤝', 'winter', 1992);
    if (md === 1212) add('双十二', '🛍️', 'winter');
    if (!events.length) return null;
    const primary = events.find(e => e.mood === 'memorial') || events.find(e => e.mood === 'quiet') || events[0];
    return { ...primary, names: [primary.name, ...events.filter(e => e !== primary).map(e => e.name)] };
  };
})();
