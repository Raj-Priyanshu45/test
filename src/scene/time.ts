const turn = Math.PI * 2;
export function watchTime(date: Date, still = false) {
  const seconds = still ? 0 : date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = still ? 9 : date.getMinutes() + seconds / 60;
  const hours = still ? 10 + 9 / 60 : (date.getHours() % 12) + minutes / 60;
  return {
    hour: (-turn * hours) / 12,
    minute: (-turn * minutes) / 60,
    second: (-turn * seconds) / 60,
    cage: (-turn * seconds) / 60,
    beat: still ? 0 : Math.sin(turn * 4 * seconds),
    drive: still ? 0 : ((date.getTime() / 1000) * turn) / 60,
  };
}
