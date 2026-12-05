package com.margelo.nitro.dev

import org.junit.Assert.assertEquals
import org.junit.Test

class ErrorReportSummaryTest {
  @Test
  fun summaryRemovesLeadingErrorPrefixBeforeStack() {
    val report = ErrorReport("Error: Boom\n    at fn (index.js:1:1)", "JavaScript Error")
    assertEquals("Boom", report.summary)
  }

  @Test
  fun summaryRemovesLeadingWarningPrefixBeforeStack() {
    val report = ErrorReport("Warning: Careful\n    at fn (index.js:1:1)", "Console Warning")
    assertEquals("Careful", report.summary)
  }

  @Test
  fun summaryPreservesNonLeadingErrorText() {
    val report = ErrorReport("TypeError: Boom\n    at fn (index.js:1:1)", "JavaScript Error")
    assertEquals("TypeError: Boom", report.summary)
  }

  @Test
  fun summaryKeepsMultipleMessageLinesBeforeStack() {
    val report = ErrorReport("Error: first line\nsecond line\n    at fn (index.js:1:1)", "JavaScript Error")
    assertEquals("first line\nsecond line", report.summary)
  }
}
