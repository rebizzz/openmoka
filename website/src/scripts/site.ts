import { initAmbientMixer } from './ambient-mixer';
import { initDesktopPreview } from './desktop-preview';
import { initCatFrames } from './frames';
import { initAccordions, initScrollReveals } from './motion';
import { initSwatDemo } from './swat-demo';
import { initSubpageWidgets } from './timer-widget';

const frames = initCatFrames();
initDesktopPreview(frames);
initSwatDemo(frames);
initAmbientMixer(frames.catFrames);
initSubpageWidgets(frames.catFrames);
initScrollReveals();
initAccordions();
