// Every game the app knows. Adding one line here puts a game on the home list, the practice log and the dev panel.
// Each game module is pure (rules + AI); its screen lives in '<id>-view.js' and is loaded by play.js.
import baseball from './baseball.js';
import digits from './digits.js';
import grid from './grid.js';
import auction from './auction.js';

export const GAMES = [baseball, auction, digits, grid];
export const byId = id => GAMES.find(g => g.id === id) || null;
