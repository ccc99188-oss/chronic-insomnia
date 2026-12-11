// Sleep efficiency + sleep window (rules: Walker 2022; 5-hour floor: Pigeon 2010)
const SleepCalc = {
  MIN: 300,
  mins: t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; },
  clock: m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; },
  run({ bed, rise, tst, mode }) {
    const b = this.mins(bed), r = this.mins(rise), sleep = Math.round(Number(tst) * 60);
    const tib = (r - b + 1440) % 1440;
    if (!tib || !(sleep > 0)) return { error: "請檢查上床、起床時間和睡眠時數。" };
    if (sleep > tib) return { error: "實際睡眠不能比躺床時間長，請檢查數字。" };
    const se = sleep / tib * 100;
    let win, rule;
    if (mode === "weekly") {
      const d = se > 90 ? 15 : se >= 85 ? 0 : -15;
      win = tib + d;
      rule = d > 0 ? "大於 90%，躺床時間增加 15 分鐘" : d < 0 ? "小於 85%，躺床時間減少 15 分鐘" : "在 85–90% 之間，躺床時間不變";
    } else { win = sleep; rule = "躺床時間設成平均實際睡眠時間"; }
    const floored = win < this.MIN;
    if (floored) {                                  // never go below 5 hours
      win = mode === "weekly" ? Math.min(tib, this.MIN) : this.MIN;
      rule = mode === "weekly" ? "小於 85%，但已到 5 小時下限，不再縮短" : "平均睡眠少於 5 小時，躺床時間設為下限 5 小時";
    }
    return { tib, se, win, rule, floored, bedtime: this.clock(r - win), rise };
  },
};
if (typeof module !== "undefined") module.exports = SleepCalc;
