package com.aneqlique.clockin.digital

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Hands the widget its timeline: a JSON list of what to show from which moment on. */
class DigitalClockModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DigitalClock")

    Function("update") { timeline: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      DigitalClockWidget.save(context, timeline)
    }
  }
}
