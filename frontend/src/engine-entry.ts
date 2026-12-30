import { renderMarkdown, parseFrontMatter, slugify } from './lib/markdown';
import { buildDocumentCss, paperSizeCss, pageMarginCss } from './lib/styles';
import { TEMPLATES, getTemplate } from './lib/templates';
import { DEFAULT_SETTINGS } from './lib/types';
import { smartFormat, unwrapOuterFence } from './lib/smartFormat';
import { assembleStandaloneHtml, buildReaderCss } from './lib/standaloneHtml';
import { toCanonicalMathMarkdown, protectMathPipesInTables, analyzeMath, convertLatexToOmml, renderMathOutcome } from './lib/mathEngine';
import { inlineSvgStyles } from './lib/inlineSvgStyles';
import { buildMobileReadingCss, resolveExportSettings } from './lib/mobileReading';

export default {
  renderMarkdown,
  parseFrontMatter,
  slugify,
  buildDocumentCss,
  paperSizeCss,
  pageMarginCss,
  TEMPLATES,
  getTemplate,
  DEFAULT_SETTINGS,
  smartFormat,
  unwrapOuterFence,
  assembleStandaloneHtml,
  buildReaderCss,
  toCanonicalMathMarkdown,
  protectMathPipesInTables,
  analyzeMath,
  convertLatexToOmml,
  renderMathOutcome,
  inlineSvgStyles,
  buildMobileReadingCss,
  resolveExportSettings,
};
