import { EventEmitter } from 'events';

export const itemEvents = new EventEmitter();
itemEvents.setMaxListeners(100);
