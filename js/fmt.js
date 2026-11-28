const D_FULL = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const D_SHORT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', timeZone: 'UTC',
});
const T_HM = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
});

const fmtFull = (ms) => D_FULL.format(new Date(ms));
const fmtShort = (ms) => D_SHORT.format(new Date(ms));
const fmtTime = (ms) => T_HM.format(new Date(ms));
const fmtStamp = (ms) => `${fmtShort(ms)} · ${fmtTime(ms)} UTC`;
