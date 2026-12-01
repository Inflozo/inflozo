// @inflozo/theme-compiler — a project's template docs in, a Ghost theme's files out (Epic 7). Story 7.1 is the mechanism:
// `compileTheme` assembles every visible section, through the section runtime's theme emitter, into templates, partials
// and one stylesheet, to the formatting contract; Story 7.2 adds `package.json`, whose marker key `THEME_MARKER` Story 7.20a
// reads; Story 7.4 its fonts, licences and stripped stylesheet, returning AD-14's record (`CssRecord`) beside
// the files; Story 7.5 its scripts and README (`tidyLicence` is exported for CI's comparison of Ghost's licence); Story 7.6
// Ghost's article (`POST_ARTICLE`) and the two markup checks CI also runs, `checkGhostMarkup` and `checkChromeText`; Story
// 7.8 the required set its quality gate holds (`REQUIRED_TEMPLATES`, `requiredTemplates`); Story 7.12 the locale files
// (`locales/en.json` and the language's, every value judged by `@inflozo/library/override`); Story 7.28 the credit and its named
// marks (`CREDIT_MARKS`, `README_PLAIN`); the later stories of the epic fill the rest of the tree. Story 7.7's gscan gate is `@inflozo/theme-compiler/gate`, and it is
// deliberately NOT exported here, so nothing that only compiles loads either gscan.

export const name = '@inflozo/theme-compiler'
export {
  checkChromeText, checkGhostMarkup, checkTripleStashes, compileTheme, CREDIT_MARKS, CSS_BUDGET_BYTES, POST_ARTICLE, README_MARK, README_PLAIN, REQUIRED_TEMPLATES,
  requiredTemplates, THEME_MARKER, THEME_MARKS, tidyLicence, pictureNames,
} from './compile.ts'
export type { CompiledTheme, CompileInput, CompilePicture, CompileSetting, CssRecord, CustomRecord, JsRecord, PictureRecord, PlacedRecord, SectionRecord } from './compile.ts'
// Story 7.29 — the theme-size budget, one table and one judge (`budget.ts`; also `@inflozo/theme-compiler/budget`, which loads no compile)
export { THEME_BUDGET, themeBudget } from './budget.ts'
export type { BudgetPart, BudgetVerdict } from './budget.ts'
export { claim, partialSlug, RESERVED, sectionSlug, SLUG_MAX } from './slug.ts'
// Story 7.18a — the compile's customer-caused refusals, one list (`refusal.ts`; also `@inflozo/theme-compiler/refusal`)
export { CompileRefusal, REFUSAL, refusalOf } from './refusal.ts'
export type { RefusalKind, RefusalTag } from './refusal.ts'
