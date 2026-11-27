// @ts-check
// Code blocks, styled from the design system's tokens. Lines new since the
// previous step use the yellow highlight: green means a passing test.
import { defineEcConfig } from "astro-expressive-code";

export default defineEcConfig({
  themes: ["github-light", "github-dark"],
  useDarkModeMediaQuery: true,
  themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
  styleOverrides: {
    codeFontFamily: "var(--font-mono)",
    uiFontFamily: "var(--font-mono)",
    codeFontSize: "14px",
    codeLineHeight: "1.75",
    borderRadius: "var(--radius-md)",
    borderColor: "var(--line)",
    codeBackground: "var(--code-bg)",
    frames: {
      editorTabBarBackground: "var(--surface-sunken)",
      editorActiveTabBackground: "var(--surface-sunken)",
      editorActiveTabIndicatorTopColor: "transparent",
      editorActiveTabIndicatorBottomColor: "transparent",
      editorTabBarBorderBottomColor: "var(--line)",
      terminalTitlebarBackground: "var(--surface-sunken)",
      terminalBackground: "var(--code-bg)",
      frameBoxShadowCssValue: "none",
    },
    textMarkers: {
      insBackground: "var(--highlight)",
      insBorderColor: "var(--highlight-mark)",
      insDiffIndicatorColor: "var(--highlight-mark)",
      markBackground: "var(--highlight)",
      markBorderColor: "var(--highlight-mark)",
    },
  },
});
