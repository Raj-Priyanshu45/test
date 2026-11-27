export type Tier = 'low' | 'medium' | 'high';
const levels: Tier[] = ['low', 'medium', 'high'];
export function governor(ceiling: Tier) {
  let rank = levels.indexOf(ceiling),
    step = 0,
    slow = 0,
    fast = 0,
    cooldown = 0;
  const value = () => ({ tier: levels[rank], scale: [1, 0.84, 0.68][step] });
  return {
    value,
    sample(ms: number) {
      if (cooldown > 0) {
        cooldown--;
        return false;
      }
      slow = ms > (rank === 2 ? 22 : rank === 1 ? 29 : 37) ? slow + 1 : 0;
      fast = ms < 17.5 ? fast + 1 : 0;
      if (slow >= 2 && (step < 2 || rank > 0)) {
        if (step < 2) step++;
        else {
          rank--;
          step = 1;
        }
        slow = fast = 0;
        cooldown = 2;
        return true;
      }
      if (fast >= 12 && (step > 0 || rank < levels.indexOf(ceiling))) {
        if (step > 0) step--;
        else {
          rank++;
          step = 1;
        }
        fast = slow = 0;
        cooldown = 5;
        return true;
      }
      return false;
    },
  };
}
