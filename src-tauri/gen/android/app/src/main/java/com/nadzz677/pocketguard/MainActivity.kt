package com.nadzz677.pocketguard

import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject
import java.io.File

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

  @Suppress("DEPRECATION")
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    activeWebView = webView
    webView.overScrollMode = View.OVER_SCROLL_NEVER
    webView.settings.apply {
      allowFileAccess = false
      allowContentAccess = true
      allowFileAccessFromFileURLs = false
      allowUniversalAccessFromFileURLs = false
      setGeolocationEnabled(false)
      saveFormData = false
    }
    webView.addJavascriptInterface(PocketGuardNativeBridge(this), "PocketGuardNative")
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

  private fun escapeJsonForJsEval(jsonLiteral: String): String {
    return jsonLiteral
      .replace("\u2028", "\\u2028")
      .replace("\u2029", "\\u2029")
      .replace("</", "<\\/")
  }

  private fun dispatchPendingSharedText() {
    val text = pendingSharedText ?: return
    val wv = activeWebView ?: return
    pendingSharedText = null
    val escaped = escapeJsonForJsEval(JSONObject.quote(text))
    val js = "window.dispatchEvent(new CustomEvent('pocketguard:shared-text', { detail: $escaped }));"
    wv.post {
      wv.evaluateJavascript(js, null)
    }
  }

  private class PocketGuardNativeBridge(private val activity: MainActivity) {
    companion object {
      private const val MAX_SAVE_BYTES = 25 * 1024 * 1024
      private const val MAX_BASE64_CHARS = 36 * 1024 * 1024
      private val ALLOWED_MIME_TYPES = setOf(
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/octet-stream"
      )
    }

    @JavascriptInterface
    fun saveFile(fileName: String, mimeType: String, base64Data: String): String {
      val result = JSONObject()
      return try {
        val normalizedMime = mimeType.trim().lowercase()
        if (normalizedMime !in ALLOWED_MIME_TYPES) {
          throw IllegalArgumentException("Unsupported file type.")
        }
        val safeName = fileName
          .replace(Regex("[^A-Za-z0-9._-]"), "_")
          .trimStart('.')
          .take(120)
          .ifBlank { "pocketguard_clean.jpg" }
        val payload = base64Data.substringAfter(",", base64Data)
        if (payload.length > MAX_BASE64_CHARS) {
          throw IllegalArgumentException("File exceeds 25 MB limit.")
        }
        val bytes = Base64.decode(payload, Base64.DEFAULT)
        if (bytes.size > MAX_SAVE_BYTES) {
          throw IllegalArgumentException("File exceeds 25 MB limit.")
        }

        val isImage = normalizedMime.startsWith("image/")
        val folder = if (isImage) "${Environment.DIRECTORY_PICTURES}/PocketGuard" else "${Environment.DIRECTORY_DOWNLOADS}/PocketGuard"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val resolver = activity.contentResolver
          val collection = if (isImage) {
            MediaStore.Images.Media.EXTERNAL_CONTENT_URI
          } else {
            MediaStore.Downloads.EXTERNAL_CONTENT_URI
          }
          val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, safeName)
            put(MediaStore.MediaColumns.MIME_TYPE, normalizedMime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, folder)
            put(MediaStore.MediaColumns.IS_PENDING, 1)
          }
          val uri = resolver.insert(collection, values)
            ?: throw IllegalStateException("Could not create destination file.")
          resolver.openOutputStream(uri)?.use { stream ->
            stream.write(bytes)
            stream.flush()
          } ?: throw IllegalStateException("Could not open destination stream.")
          values.clear()
          values.put(MediaStore.MediaColumns.IS_PENDING, 0)
          resolver.update(uri, values, null, null)
          result.put("ok", true)
          result.put("location", "$folder/$safeName")
        } else {
          val dir = File(activity.getExternalFilesDir(Environment.DIRECTORY_PICTURES), "PocketGuard")
          dir.mkdirs()
          val file = File(dir, safeName)
          val canonicalDir = dir.canonicalPath + File.separator
          if (!file.canonicalPath.startsWith(canonicalDir)) {
            throw SecurityException("Invalid destination path.")
          }
          file.writeBytes(bytes)
          result.put("ok", true)
          result.put("location", file.absolutePath)
        }
        result.toString()
      } catch (e: Exception) {
        result.put("ok", false)
        result.put("error", e.message ?: "Failed to save file.")
        result.toString()
      }
    }

    @JavascriptInterface
    fun getDeviceCheckup(): String {
      return PocketGuardBridge.readDeviceCheckupJson(activity)
    }

    @JavascriptInterface
    fun getAppPermissions(): String {
      return PocketGuardBridge.readAppPermissionsJson(activity)
    }

    @JavascriptInterface
    fun getSystemUpdates(): String {
      return PocketGuardBridge.readSystemUpdatesJson(activity)
    }

    @JavascriptInterface
    fun openSettings(target: String, packageName: String): Boolean {
      activity.runOnUiThread {
        PocketGuardBridge.openAndroidSettings(
          activity,
          target,
          packageName.ifBlank { null }
        )
      }
      return true
    }

    @JavascriptInterface
    fun setTorch(enabled: Boolean): Boolean {
      return PocketGuardBridge.setTorchMode(activity, enabled)
    }

    @JavascriptInterface
    fun setSystemBars(isDark: Boolean) {
      PocketGuardBridge.syncSystemBars(activity, isDark)
    }

    @JavascriptInterface
    fun haptic() {
      PocketGuardBridge.triggerLightHaptic(activity)
    }

    @JavascriptInterface
    fun setScreenPrivacy(enabled: Boolean) {
      PocketGuardBridge.setScreenPrivacy(activity, enabled)
    }

    @JavascriptInterface
    fun canUseAppLock(): Boolean {
      return PocketGuardBridge.canUseAppLock(activity)
    }

    @JavascriptInterface
    fun requestBiometricAuth(reason: String) {
      val safeReason = reason.trim().take(120)
      PocketGuardBridge.authenticateBiometric(activity, safeReason) { ok, error ->
        val payload = JSONObject()
        payload.put("ok", ok)
        if (!error.isNullOrBlank()) {
          payload.put("error", error.take(200))
        }
        val safePayload = activity.escapeJsonForJsEval(payload.toString())
        val js = "window.dispatchEvent(new CustomEvent('pocketguard:auth-result', { detail: $safePayload }));"
        activity.activeWebView?.post {
          activity.activeWebView?.evaluateJavascript(js, null)
        }
      }
    }
  }
}
