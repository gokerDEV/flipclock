import { ELEMENT_CSS } from './styles.generated.js';

let sharedSheet: CSSStyleSheet | null = null;

/**
 * Applies the minified `<flip-clock>` stylesheet to a Shadow DOM root using
 * constructable stylesheets when supported, with a `<style>` fallback.
 */
export function applyElementStyles(shadowRoot: ShadowRoot): void {
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    'adoptedStyleSheets' in shadowRoot
  ) {
    if (!sharedSheet) {
      sharedSheet = new CSSStyleSheet();
      sharedSheet.replaceSync(ELEMENT_CSS);
    }
    shadowRoot.adoptedStyleSheets = [sharedSheet];
    return;
  }

  const style = document.createElement('style');
  style.textContent = ELEMENT_CSS;
  shadowRoot.prepend(style);
}
