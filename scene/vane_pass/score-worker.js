import {soundtrack} from './sound.js';
const channels=soundtrack();
self.postMessage(channels,channels.map(c=>c.buffer));
