// Move time-limited business above this week's competitions. Put standing invitations underneath.
import { delivery, firstHelping, readyFood, SCREENS, type Game } from '../game';
import { turnOf } from '../house';

export function mondayBoard(game: Game) {
  const calls = SCREENS.flatMap(s => {
    const text = s.notice?.(game);
    return text ? [{ text, id: s.id }] : [];
  });
  const order = delivery(game);
  const priority = (id: string): number => {
    switch (id) {
      case 'knights': case 'contract': case 'court': case 'land': return 0;
      case 'workshop': return order && order.due < turnOf(game.house) ? 1 : 2;
      case 'farm': return readyFood(game,'strip') || readyFood(game,'yard') || firstHelping(game) ? 1 : 2;
      case 'stud': return game.brings.foal ? 1 : 2;
      case 'hosting': return game.house.week===1 && game.hosting.tables?.some(t=>t.season===game.house.season-1) ? 2 : 4;
      case 'lodgers': case 'armoury': return 3;
      default: return 4;
    }
  };
  const first = calls.filter(c => priority(c.id) < 4).sort((a,b) => priority(a.id) - priority(b.id));
  return { first, later: calls.filter(c => priority(c.id) === 4) };
}
