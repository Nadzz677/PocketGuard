package com.nadzz677.pocketguard

import android.Manifest
import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.HapticFeedbackConstants
import android.view.WindowManager
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.fragment.app.FragmentActivity
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * Native Android helpers for PocketGuard (com.nadzz677.pocketguard).
 * Zero location permission, zero QUERY_ALL_PACKAGES, strictly read-only inspection.
 */
object PocketGuardBridge {

    private const val MAX_SHARED_TEXT_CHARS = 16_384
    private val VALID_PACKAGE_NAME = Regex("^[A-Za-z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)+$")

    fun extractSharedText(intent: Intent?): String? {
        if (intent?.action != Intent.ACTION_SEND) return null
        if (intent.type?.startsWith("text/") != true) return null
        val raw = intent.getStringExtra(Intent.EXTRA_TEXT) ?: return null
        return raw.trim().take(MAX_SHARED_TEXT_CHARS).ifEmpty { null }
    }

    private fun monthsSincePatch(patch: String): Int {
        return try {
            val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val patchDate = fmt.parse(patch) ?: return -1
            val patchCal = Calendar.getInstance().apply { time = patchDate }
            val nowCal = Calendar.getInstance()
            val years = nowCal.get(Calendar.YEAR) - patchCal.get(Calendar.YEAR)
            val months = nowCal.get(Calendar.MONTH) - patchCal.get(Calendar.MONTH)
            (years * 12 + months).coerceAtLeast(0)
        } catch (_: Exception) {
            -1
        }
    }

    fun readNetworkSnapshot(context: Context): JSONObject {
        val obj = JSONObject()
        var transport = "Offline"
        var hasWifi = false
        var hasVpn = false
        var captivePortal = false
        var validated = false
        var privateDnsActive = false
        var privateDnsHost = ""

        try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            val network = cm?.activeNetwork
            val caps = if (network != null) cm.getNetworkCapabilities(network) else null
            if (caps != null) {
                hasWifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                val hasCell = caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                hasVpn = caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
                captivePortal = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_CAPTIVE_PORTAL)
                validated = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                transport = when {
                    hasWifi && hasVpn -> "Wi-Fi + VPN"
                    hasWifi -> "Wi-Fi"
                    hasCell && hasVpn -> "Mobile data + VPN"
                    hasCell -> "Mobile data"
                    hasVpn -> "VPN"
                    else -> "Connected"
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && network != null) {
                val props = cm.getLinkProperties(network)
                if (props != null) {
                    privateDnsActive = props.isPrivateDnsActive
                    privateDnsHost = props.privateDnsServerName ?: ""
                }
            }
        } catch (_: Exception) {
            // Keep safe defaults
        }

        obj.put("transport", transport)
        obj.put("hasWifi", hasWifi)
        obj.put("hasVpn", hasVpn)
        obj.put("captivePortal", captivePortal)
        obj.put("validated", validated)
        obj.put("privateDnsActive", privateDnsActive)
        obj.put("privateDnsHost", privateDnsHost)
        return obj
    }

    @Suppress("DEPRECATION")
    private fun getPackageInfoCompat(pm: PackageManager, pkg: String, flags: Int): PackageInfo? {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(flags.toLong()))
            } else {
                pm.getPackageInfo(pkg, flags)
            }
        } catch (_: Exception) {
            null
        }
    }

    @Suppress("DEPRECATION")
    fun readAppPermissionsJson(context: Context): String {
        val pm = context.packageManager
        val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val resolved = try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(
                    launcherIntent,
                    PackageManager.ResolveInfoFlags.of(0L)
                )
            } else {
                pm.queryIntentActivities(launcherIntent, 0)
            }
        } catch (_: Exception) {
            emptyList()
        }

        val seen = LinkedHashSet<String>()
        val appsArray = JSONArray()

        for (ri in resolved) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == context.packageName || !seen.add(pkg)) continue

            val info = getPackageInfoCompat(pm, pkg, PackageManager.GET_PERMISSIONS) ?: continue
            val appInfo = info.applicationInfo ?: continue
            val isSystem = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0

            val reqPerms = info.requestedPermissions ?: emptyArray()
            val reqFlags = info.requestedPermissionsFlags ?: IntArray(0)
            val grantedTags = LinkedHashSet<String>()

            for (i in reqPerms.indices) {
                val granted = i < reqFlags.size &&
                    (reqFlags[i] and PackageInfo.REQUESTED_PERMISSION_GRANTED) != 0
                if (!granted) continue
                when (reqPerms[i]) {
                    Manifest.permission.CAMERA -> grantedTags.add("camera")
                    Manifest.permission.RECORD_AUDIO -> grantedTags.add("mic")
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION -> grantedTags.add("location")
                    Manifest.permission.READ_CONTACTS -> grantedTags.add("contacts")
                    Manifest.permission.READ_SMS,
                    Manifest.permission.RECEIVE_SMS -> grantedTags.add("sms")
                    Manifest.permission.READ_CALL_LOG -> grantedTags.add("calls")
                }
            }

            if (grantedTags.isEmpty()) continue
            val label = try {
                pm.getApplicationLabel(appInfo).toString()
            } catch (_: Exception) {
                pkg
            }

            val item = JSONObject()
            item.put("packageName", pkg)
            item.put("appName", label)
            item.put("isSystem", isSystem)
            val permsArr = JSONArray()
            grantedTags.forEach { permsArr.put(it) }
            item.put("permissions", permsArr)
            appsArray.put(item)
        }

        val root = JSONObject()
        root.put("totalScanned", seen.size)
        root.put("apps", appsArray)
        return root.toString()
    }

    fun readDeviceCheckupJson(context: Context): String {
        val net = readNetworkSnapshot(context)
        val km = context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        val screenLockOn = km?.isDeviceSecure == true

        val usbDebuggingOn = try {
            Settings.Global.getInt(context.contentResolver, Settings.Global.ADB_ENABLED, 0) != 0
        } catch (_: Exception) {
            false
        }

        val patch = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Build.VERSION.SECURITY_PATCH ?: "Unknown"
        } else {
            "Unknown"
        }
        val patchMonths = monthsSincePatch(patch)
        val patchOk = patchMonths in 0..3

        val permsJson = JSONObject(readAppPermissionsJson(context))
        val appsArr = permsJson.optJSONArray("apps") ?: JSONArray()
        var userHighPermApps = 0
        for (i in 0 until appsArr.length()) {
            val app = appsArr.optJSONObject(i) ?: continue
            if (!app.optBoolean("isSystem", false)) {
                val perms = app.optJSONArray("permissions") ?: JSONArray()
                if (perms.length() >= 3) {
                    userHighPermApps += 1
                }
            }
        }

        val checks = JSONArray()

        // 1. Network & Wi-Fi
        val captive = net.optBoolean("captivePortal", false)
        val privateDns = net.optBoolean("privateDnsActive", false)
        val wifiPass = !captive
        val wifiDetail = when {
            captive -> "Public sign-in Wi-Fi detected. Avoid banking or entering passwords until you switch to mobile data or VPN."
            privateDns -> "${net.optString("transport")} with Private DNS active."
            else -> "${net.optString("transport")} connected. Turn on Private DNS for extra scam-domain blocking."
        }
        checks.put(
            JSONObject()
                .put("id", "wifi")
                .put("title", "Wi-Fi & network safety")
                .put("status", if (wifiPass) "pass" else "warn")
                .put("detail", wifiDetail)
                .put("tip", if (captive) "Switch to mobile data for sensitive logins." else if (privateDns) "Your connection uses Private DNS protection." else "Open Private DNS guide to add scam blocking.")
                .put("actionTarget", if (captive || privateDns) "wifi" else "private_dns")
        )

        // 2. Screen lock
        checks.put(
            JSONObject()
                .put("id", "screen_lock")
                .put("title", "Screen lock protection")
                .put("status", if (screenLockOn) "pass" else "warn")
                .put(
                    "detail",
                    if (screenLockOn) "PIN, password, or biometric lock is enabled."
                    else "No screen lock is set. Anyone holding your phone can open your apps."
                )
                .put("tip", "Set a strong 6-digit PIN or biometric lock in Android Security settings.")
                .put("actionTarget", "security")
        )

        // 3. USB Debugging
        checks.put(
            JSONObject()
                .put("id", "usb_debugging")
                .put("title", "USB debugging")
                .put("status", if (!usbDebuggingOn) "pass" else "warn")
                .put(
                    "detail",
                    if (!usbDebuggingOn) "USB debugging is turned off."
                    else "USB debugging is currently on. Turn it off when you are not developing or testing."
                )
                .put("tip", "Open Developer options and switch off USB debugging when done.")
                .put("actionTarget", "developer")
        )

        // 4. OS security patch
        val patchDetail = if (patchMonths >= 0) {
            "Android ${Build.VERSION.RELEASE} (security patch $patch, about $patchMonths mo old)."
        } else {
            "Android ${Build.VERSION.RELEASE} (patch date $patch)."
        }
        checks.put(
            JSONObject()
                .put("id", "os_patch")
                .put("title", "Android security patch")
                .put("status", if (patchOk) "pass" else "warn")
                .put("detail", patchDetail)
                .put("tip", "Check Android System updates to install the latest security fixes.")
                .put("actionTarget", "system_update")
        )

        // 5. Risky permissions
        val permsPass = userHighPermApps <= 4
        checks.put(
            JSONObject()
                .put("id", "permissions")
                .put("title", "Sensitive app access")
                .put("status", if (permsPass) "pass" else "warn")
                .put(
                    "detail",
                    "$userHighPermApps user apps have 3 or more sensitive permissions (camera, mic, location, contacts, or SMS)."
                )
                .put("tip", "Review App permissions and remove access from apps you rarely use.")
                .put("actionTarget", "app_permissions")
        )

        var passed = 0
        var firstWarning = "All 5 core phone checks passed."
        for (i in 0 until checks.length()) {
            val row = checks.getJSONObject(i)
            if (row.getString("status") == "pass") {
                passed += 1
            } else if (firstWarning == "All 5 core phone checks passed.") {
                firstWarning = row.getString("detail")
            }
        }

        val root = JSONObject()
        root.put("passedCount", passed)
        root.put("totalCount", checks.length())
        root.put("headline", firstWarning)
        root.put("network", net)
        root.put("checks", checks)
        return root.toString()
    }

    fun readSystemUpdatesJson(context: Context): String {
        val pm = context.packageManager
        val patch = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Build.VERSION.SECURITY_PATCH ?: "Unknown"
        } else {
            "Unknown"
        }
        val patchMonths = monthsSincePatch(patch)

        val gmsInfo = getPackageInfoCompat(pm, "com.google.android.gms", 0)
        val gmsVersion = gmsInfo?.versionName ?: "Not detected"

        val webViewInfo = getPackageInfoCompat(pm, "com.google.android.webview", 0)
            ?: getPackageInfoCompat(pm, "com.android.webview", 0)
            ?: getPackageInfoCompat(pm, "com.android.chrome", 0)
        val webViewVersion = webViewInfo?.versionName ?: "Built-in"

        val deviceName = listOf(Build.MANUFACTURER ?: "", Build.MODEL ?: "")
            .filter { it.isNotBlank() }
            .joinToString(" ")
            .ifBlank { "Android device" }

        val root = JSONObject()
        root.put("deviceName", deviceName)
        root.put("androidRelease", Build.VERSION.RELEASE ?: "Unknown")
        root.put("sdkInt", Build.VERSION.SDK_INT)
        root.put("securityPatch", patch)
        root.put("patchAgeMonths", patchMonths)
        root.put("playServicesVersion", gmsVersion)
        root.put("webViewVersion", webViewVersion)
        return root.toString()
    }

    fun openAndroidSettings(activity: Activity, target: String, packageName: String?): Boolean {
        val intent = when (target) {
            "wifi" -> Intent(Settings.ACTION_WIFI_SETTINGS)
            "wireless" -> Intent(Settings.ACTION_WIRELESS_SETTINGS)
            "security" -> Intent(Settings.ACTION_SECURITY_SETTINGS)
            "developer" -> Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
            "system_update" -> Intent("android.settings.SYSTEM_UPDATE_SETTINGS")
            "app_details" -> {
                val safePkg = packageName?.trim()
                if (!safePkg.isNullOrBlank() && safePkg.length <= 128 && VALID_PACKAGE_NAME.matches(safePkg)) {
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.parse("package:$safePkg")
                    }
                } else {
                    Intent(Settings.ACTION_APPLICATION_SETTINGS)
                }
            }
            else -> Intent(Settings.ACTION_SETTINGS)
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            activity.startActivity(intent)
            true
        } catch (_: Exception) {
            try {
                activity.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    fun setTorchMode(context: Context, enabled: Boolean): Boolean {
        return try {
            val cm = context.getSystemService(Context.CAMERA_SERVICE) as? CameraManager ?: return false
            for (id in cm.cameraIdList) {
                val chars = cm.getCameraCharacteristics(id)
                val hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                val lensFacing = chars.get(CameraCharacteristics.LENS_FACING)
                if (hasFlash && lensFacing == CameraCharacteristics.LENS_FACING_BACK) {
                    cm.setTorchMode(id, enabled)
                    return true
                }
            }
            false
        } catch (_: Exception) {
            false
        }
    }

    /** Check whether Android Biometric or device PIN/pattern/password lock is available. */
    fun canUseAppLock(context: Context): Boolean {
        val km = context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        if (km?.isDeviceSecure == true) return true
        val bm = BiometricManager.from(context)
        val status = bm.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
        )
        return status == BiometricManager.BIOMETRIC_SUCCESS
    }

    /** Launch native Android BiometricPrompt with device PIN/pattern fallback. */
    fun authenticateBiometric(
        activity: FragmentActivity,
        reason: String,
        onResult: (Boolean, String?) -> Unit
    ) {
        activity.runOnUiThread {
            if (!canUseAppLock(activity)) {
                onResult(false, "Set a screen PIN, pattern, or fingerprint in Android Settings first.")
                return@runOnUiThread
            }
            try {
                val executor = ContextCompat.getMainExecutor(activity)
                val prompt = BiometricPrompt(
                    activity,
                    executor,
                    object : BiometricPrompt.AuthenticationCallback() {
                        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                            onResult(true, null)
                        }

                        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                            onResult(false, errString.toString())
                        }
                    }
                )
                val info = BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock PocketGuard")
                    .setSubtitle(reason.ifBlank { "Verify with fingerprint, face, or phone PIN" })
                    .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG or
                            BiometricManager.Authenticators.DEVICE_CREDENTIAL
                    )
                    .build()
                prompt.authenticate(info)
            } catch (e: Exception) {
                onResult(false, e.message ?: "Could not open biometric prompt.")
            }
        }
    }

    /** Toggle FLAG_SECURE to hide app preview in Recents and block screenshots. */
    fun setScreenPrivacy(activity: Activity, enabled: Boolean) {
        activity.runOnUiThread {
            if (enabled) {
                activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
            } else {
                activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
            }
        }
    }

    /** Sync Android status bar and navigation bar icon contrast with Light / Dark theme. */
    fun syncSystemBars(activity: Activity, isDark: Boolean) {
        activity.runOnUiThread {
            val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
            controller.isAppearanceLightStatusBars = !isDark
            controller.isAppearanceLightNavigationBars = !isDark
        }
    }

    /** Subtle native Android tactile feedback on key taps and toggles. */
    fun triggerLightHaptic(activity: Activity) {
        activity.runOnUiThread {
            activity.window.decorView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        }
    }

    fun buildBackEventScript(): String =
        "window.dispatchEvent(new CustomEvent('pocketguard:back', { cancelable: true }));"
}
