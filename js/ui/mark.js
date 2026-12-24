/* The app mark: a lime tile with the B. */
import { raw } from '../core/dom.js';

const B = 'M150 104h132c52 0 92 36 92 84 0 30-15 54-40 68 34 13 56 42 56 78 0 52-42 90-100 90H150zM214 162v64h62c20 0 34-13 34-32s-14-32-34-32zM214 282v84h72c25 0 42-17 42-42s-17-42-42-42z';

export const mark = (size = 84) =>
  raw(
    `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="116" fill="#c8ff4d"/><path fill="#0b0d10" fill-rule="evenodd" d="${B}"/></svg>`,
  );
