# Keep JavascriptInterface entry points safe if minification is ever enabled
-keepclassmembers class cn.mathphysics.interns.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
