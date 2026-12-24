// Whether things may slide: not with reduced motion (the phone's or the app's own), and not where the
// browser cannot animate an element.
export const slides = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
  && !document.documentElement.classList.contains('reduce-motion')
  && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
