package com.nadzz677.pocketguard

import android.app.Activity
import android.content.Intent
import android.os.Build

/**
 * Phase 1 Kotlin native bridge stubs for PocketGuard (com.nadzz677.pocketguard).
 * Concrete Android integrations will be connected in Phases 2 through 5.
 */
object PocketGuardBridge {

    /** Phase 2: Extract shared link or text from incoming Android ACTION_SEND intents. */
    fun extractSharedText(intent: Intent?): String? {
        if (intent?.action != Intent.ACTION_SEND) return null
        if (intent.type?.startsWith("text/") != true) return null
        return intent.getStringExtra(Intent.EXTRA_TEXT)
    }

    /** Phase 3: Storage Access Framework (SAF) file picker / saver placeholder. */
    fun isSafSupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    /** Phase 4: Read-only Wi-Fi and device checkup snapshot stub. */
    fun readDeviceCheckupSummary(): Map<String, Any> = mapOf(
        "androidSdk" to Build.VERSION.SDK_INT,
        "androidRelease" to (Build.VERSION.RELEASE ?: "unknown"),
        "securityPatch" to (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) Build.VERSION.SECURITY_PATCH else "unknown")
    )

    /** Phase 4: PackageManager app permissions & system updates stub. */
    fun listInstalledPackagesCount(activity: Activity): Int {
        return try {
            activity.packageManager.getInstalledPackages(0).size
        } catch (_: Exception) {
            0
        }
    }

    /** Phase 5: BiometricPrompt app lock availability stub. */
    fun isAppLockSupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P

    /** Phase 5: Edge-to-edge system bar sync stub. */
    fun syncSystemBars(@Suppress("UNUSED_PARAMETER") activity: Activity, @Suppress("UNUSED_PARAMETER") isDark: Boolean) {
        // Implemented in Phase 5 with WindowInsetsControllerCompat
    }

    /** Phase 5: Subtle tactile haptics stub. */
    fun triggerLightHaptic(@Suppress("UNUSED_PARAMETER") activity: Activity) {
        // Implemented in Phase 5 via HapticFeedbackConstants
    }

    /** Phase 5: Dispatch LIFO back-press event into the WebView (shows Leave PocketGuard? on root tabs). */
    fun buildBackEventScript(): String =
        "window.dispatchEvent(new CustomEvent('pocketguard:back', { cancelable: true }));"
}
