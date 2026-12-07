package cn.mathphysics.interns

import android.animation.ArgbEvaluator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.view.animation.DecelerateInterpolator
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.annotation.Keep
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader
import java.io.File

class MainActivity : AppCompatActivity() {

    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader

    @Volatile
    private var swipeAllowed = true
    private var lastBackPressMs = 0L

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        swipeRefresh = findViewById(R.id.swipe_refresh)
        webView = findViewById(R.id.webview)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        swipeRefresh.setColorSchemeColors(
            Color.parseColor("#0A66FF"),
            Color.parseColor("#0B8F7F")
        )
        swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            !swipeAllowed || webView.scrollY > 0
        }
        swipeRefresh.setOnRefreshListener {
            webView.evaluateJavascript("window.__appRefreshData && window.__appRefreshData();", null)
        }

        webView.setBackgroundColor(Color.parseColor("#05091A"))
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                if (request.url.host == ASSET_HOST) {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
                return null
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                if (uri.host == ASSET_HOST) {
                    return false
                }
                openExternalUri(uri)
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                swipeRefresh.isRefreshing = false
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript("(window.__appHandleBack ? window.__appHandleBack() : false)") { raw ->
                    if (raw == "true") {
                        return@evaluateJavascript
                    }
                    val now = System.currentTimeMillis()
                    if (now - lastBackPressMs < 2000L) {
                        finish()
                    } else {
                        lastBackPressMs = now
                        Toast.makeText(
                            this@MainActivity,
                            "再按一次退出数理实习观测站",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(START_URL)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("AndroidBridge")
        webView.destroy()
        super.onDestroy()
    }

    private fun openExternalUri(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
            Toast.makeText(this, "未找到可打开该链接的应用", Toast.LENGTH_SHORT).show()
        }
    }

    private fun decodeBase64Png(base64Png: String): ByteArray? {
        return try {
            val clean = base64Png.substringAfter("base64,", base64Png)
            Base64.decode(clean, Base64.DEFAULT)
        } catch (_: Exception) {
            null
        }
    }

    @Keep
    inner class AndroidBridge {

        @JavascriptInterface
        fun copyText(text: String): Boolean {
            return try {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("数理实习观测站", text))
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun haptic(kind: String) {
            runOnUiThread {
                val code = if (kind == "confirm" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    HapticFeedbackConstants.CONFIRM
                } else if (kind == "confirm") {
                    HapticFeedbackConstants.VIRTUAL_KEY
                } else {
                    HapticFeedbackConstants.CLOCK_TICK
                }
                webView.performHapticFeedback(code)
            }
        }

        @JavascriptInterface
        fun setSwipeRefreshEnabled(enabled: Boolean) {
            swipeAllowed = enabled
            runOnUiThread {
                swipeRefresh.isEnabled = enabled
            }
        }

        @JavascriptInterface
        fun onRefreshDone() {
            runOnUiThread {
                swipeRefresh.isRefreshing = false
            }
        }

        @JavascriptInterface
        fun splashDone() {
            runOnUiThread {
                val nightFlags = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                val isNight = nightFlags == Configuration.UI_MODE_NIGHT_YES
                val startColor = Color.parseColor("#05091A")
                val barColor = Color.parseColor(if (isNight) "#000000" else "#F2F2F7")
                val bgDrawable = ColorDrawable(startColor)
                window.setBackgroundDrawable(bgDrawable)
                webView.setBackgroundColor(Color.TRANSPARENT)

                val insetsController = WindowInsetsControllerCompat(window, window.decorView)
                var iconsUpdated = false
                val evaluator = ArgbEvaluator()
                ValueAnimator.ofFloat(0f, 1f).apply {
                    duration = 480L
                    interpolator = DecelerateInterpolator()
                    addUpdateListener { anim ->
                        val frac = anim.animatedFraction
                        val c = evaluator.evaluate(frac, startColor, barColor) as Int
                        window.statusBarColor = c
                        window.navigationBarColor = c
                        bgDrawable.color = c
                        if (!iconsUpdated && frac >= 0.4f) {
                            iconsUpdated = true
                            insetsController.isAppearanceLightStatusBars = !isNight
                            insetsController.isAppearanceLightNavigationBars = !isNight
                        }
                    }
                    start()
                }
            }
        }

        @JavascriptInterface
        fun shareText(text: String) {
            runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, text)
                    }
                    startActivity(Intent.createChooser(intent, "转发到微信或好友"))
                } catch (_: Exception) {
                    Toast.makeText(this@MainActivity, "无法唤起系统分享", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun savePosterBase64(base64Png: String, filename: String): Boolean {
            val bytes = decodeBase64Png(base64Png) ?: return false
            val safeName = if (filename.endsWith(".png", ignoreCase = true)) filename else "数理实习观测站-分享海报.png"
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
                        put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                        put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/数理实习观测站")
                        put(MediaStore.Images.Media.IS_PENDING, 1)
                    }
                    val resolver = contentResolver
                    val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values) ?: return false
                    resolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
                    values.clear()
                    values.put(MediaStore.Images.Media.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                } else {
                    val dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES) ?: File(filesDir, "posters")
                    if (!dir.exists()) dir.mkdirs()
                    File(dir, safeName).writeBytes(bytes)
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun sharePosterBase64(base64Png: String, caption: String) {
            val bytes = decodeBase64Png(base64Png)
            if (bytes == null) {
                runOnUiThread {
                    Toast.makeText(this@MainActivity, "海报生成失败，请重试", Toast.LENGTH_SHORT).show()
                }
                return
            }
            runOnUiThread {
                try {
                    val dir = File(cacheDir, "posters").apply { if (!exists()) mkdirs() }
                    val outFile = File(dir, "share-poster.png").apply { writeBytes(bytes) }
                    val uri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "${packageName}.fileprovider",
                        outFile
                    )
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "image/png"
                        putExtra(Intent.EXTRA_STREAM, uri)
                        if (caption.isNotBlank()) {
                            putExtra(Intent.EXTRA_TEXT, caption)
                        }
                        clipData = ClipData.newRawUri("", uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(intent, "发送海报到微信"))
                } catch (_: Exception) {
                    Toast.makeText(this@MainActivity, "系统分享唤起失败", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    companion object {
        private const val ASSET_HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://appassets.androidplatform.net/assets/www/index.html"
    }
}
