package com.nadzz677.pocketguard

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject

class MainActivity : TauriActivity() {
  override val handleBackNavigation: Boolean = false

  private var activeWebView: WebView? = null
  private var lastTopDp: Int = 36
  private var lastBottomDp: Int = 20
  private var pendingSharedText: String? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    pendingSharedText = PocketGuardBridge.extractSharedText(intent)

    val controller = WindowCompat.getInsetsController(window, window.decorView)
    controller.isAppearanceLightStatusBars = true
    controller.isAppearanceLightNavigationBars = true

    ViewCompat.setOnApplyWindowInsetsListener(window.decorView) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      val density = resources.displayMetrics.density.coerceAtLeast(1f)
      lastTopDp = (bars.top / density).toInt()
      lastBottomDp = (bars.bottom / density).toInt()
      pushSafeAreaInsets()
      ViewCompat.onApplyWindowInsets(view, insets)
    }

    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        val wv = activeWebView
        if (wv != null) {
          wv.post {
            wv.evaluateJavascript(PocketGuardBridge.buildBackEventScript(), null)
          }
        } else {
          finish()
        }
      }
    })
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    val shared = PocketGuardBridge.extractSharedText(intent)
    if (!shared.isNullOrBlank()) {
      pendingSharedText = shared
      dispatchPendingSharedText()
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    activeWebView = webView
    webView.overScrollMode = View.OVER_SCROLL_NEVER
    webView.postDelayed({
      pushSafeAreaInsets()
      dispatchPendingSharedText()
    }, 300)
    webView.postDelayed({
      pushSafeAreaInsets()
      dispatchPendingSharedText()
    }, 950)
  }

  private fun pushSafeAreaInsets() {
    val wv = activeWebView ?: return
    val js = """
      (function() {
        document.documentElement.style.setProperty('--pg-inset-top', '${lastTopDp}px');
        document.documentElement.style.setProperty('--pg-inset-bottom', '${lastBottomDp}px');
      })();
    """.trimIndent()
    wv.post {
      wv.evaluateJavascript(js, null)
    }
  }

  private fun dispatchPendingSharedText() {
    val text = pendingSharedText ?: return
    val wv = activeWebView ?: return
    pendingSharedText = null
    val escaped = JSONObject.quote(text)
    val js = "window.dispatchEvent(new CustomEvent('pocketguard:shared-text', { detail: $escaped }));"
    wv.post {
      wv.evaluateJavascript(js, null)
    }
  }
}
