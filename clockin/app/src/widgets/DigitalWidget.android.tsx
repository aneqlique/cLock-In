import { requireNativeModule } from 'expo';
import type { DigitalProps, Entry } from './data';

const native = requireNativeModule<{ update: (timeline: string) => void }>('DigitalClock');

/** Android: drawn by modules/digital-clock, because widgets made here can't show the time live. */
export default {
  updateTimeline: (entries: Entry<DigitalProps>[]) =>
    native.update(JSON.stringify(entries.map(({ date, props }) => ({ ...props, at: date.getTime(), use24h: !props.after })))),
};
