import 'rrweb/dist/style.css';
import './tokens.css';
import './style.css';
import { setupDeck } from './deck';
import { setupMask } from './mask';
import { setupMonitor } from './monitor';
import { setupOrder } from './order';
import { Session } from './session';

const session = new Session();
const monitor = setupMonitor(session);

setupOrder(() => {
  session.markBug();
  monitor.onBug();
});
setupMask();
session.start();
setupDeck(session);
