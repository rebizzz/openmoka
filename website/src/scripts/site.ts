import { initCatFrames } from './frames';
import { initAccordions, initScrollReveals } from './motion';
import { initDemoPanelLinks } from './paneldemo';
import { initDesktopPreview } from './deskpreview';
import { initAmbientMixer } from './soundmixer';
import { initSwatDemo } from './swatdemo';
import { initSubpageWidgets } from './timerwidget';

const frames = initCatFrames();
initDesktopPreview(frames);
initSwatDemo(frames);
initAmbientMixer(frames.catFrames);
initSubpageWidgets(frames.catFrames);
initDemoPanelLinks();
initScrollReveals();
initAccordions();
