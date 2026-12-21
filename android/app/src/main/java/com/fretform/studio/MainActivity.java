package com.fretform.studio;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/index.html";
    private static final String ROUTE_STATE = "fretform.route";
    private static final int MICROPHONE_PERMISSION = 111;

    private FrameLayout surface;
    private WebView studio;
    private PermissionRequest pendingCapture;
    private boolean awaitingPermission;
    private boolean backPending;
    private boolean started;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        surface = new FrameLayout(this);
        surface.setBackgroundColor(getColor(R.color.studio_chrome));
        configureSystemBars();
        setContentView(surface);
        String route = state == null ? "" : state.getString(ROUTE_STATE, "");
        openStudio(HOME + route);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    @SuppressWarnings("deprecation")
    private void configureSystemBars() {
        Window window = getWindow();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            surface.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            surface.setOnApplyWindowInsetsListener((view, insets) -> {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
                return insets.consumeSystemWindowInsets();
            });
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openStudio(String url) {
        surface.removeAllViews();
        WebView view = new WebView(this);
        studio = view;
        view.setBackgroundColor(getColor(R.color.studio_background));
        view.setHorizontalScrollBarEnabled(false);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        view.setWebViewClient(new AssetClient());
        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                requestCapture(request);
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == pendingCapture) pendingCapture = null;
            }
        });
        surface.addView(view, new FrameLayout.LayoutParams(-1, -1));
        view.loadUrl(url);
    }

    private static boolean localOrigin(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && HOST.equals(uri.getEncodedAuthority());
    }

    private static boolean localDocument(Uri uri) {
        return localOrigin(uri) && "/assets/index.html".equals(uri.getEncodedPath());
    }

    private final class AssetClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getEncodedPath();
            if (!localOrigin(uri) || !"GET".equals(request.getMethod()) || path == null
                    || !path.startsWith("/assets/")) {
                return missingAsset();
            }
            String name = path.substring("/assets/".length());
            String mime = assetMime(name);
            if (mime == null) return missingAsset();
            try {
                InputStream data = getAssets().open(name, AssetManager.ACCESS_STREAMING);
                Map<String, String> headers = new HashMap<>();
                headers.put("X-Content-Type-Options", "nosniff");
                // An updated APK must always serve the matching HTML, JavaScript and styles together.
                headers.put("Cache-Control", "no-store");
                if ("text/html".equals(mime)) {
                    headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; "
                            + "style-src 'self' 'unsafe-inline'; img-src 'self'; "
                            + "font-src 'self'; base-uri 'none'; form-action 'none'");
                }
                return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, data);
            } catch (IOException e) {
                return missingAsset();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !request.isForMainFrame() || !localDocument(request.getUrl());
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return !localDocument(Uri.parse(url));
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame() && studio == view) showRecovery();
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
            if (request.isForMainFrame() && studio == view) showRecovery();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (studio == view) showRecovery();
            return true;
        }
    }

    private static String assetMime(String name) {
        switch (name) {
            case "index.html": return "text/html";
            case "style.css": return "text/css";
            case "app.js":
            case "music.js": return "application/javascript";
            case "grain.svg":
            case "headstock.svg":
            case "pick.svg": return "image/svg+xml";
            default: return null;
        }
    }

    private static WebResourceResponse missingAsset() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private boolean trustedForeground(PermissionRequest request) {
        return started && studio != null && !isFinishing() && !isDestroyed() && localOrigin(request.getOrigin())
                && studio.getUrl() != null && localDocument(Uri.parse(studio.getUrl()));
    }

    private void requestCapture(PermissionRequest request) {
        String[] resources = request.getResources();
        if (!trustedForeground(request) || resources.length != 1
                || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        cancelCaptureRequest();
        pendingCapture = request;
        if (!awaitingPermission) {
            awaitingPermission = true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE_PERMISSION);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != MICROPHONE_PERMISSION) return;
        awaitingPermission = false;
        PermissionRequest request = pendingCapture;
        pendingCapture = null;
        if (request == null) return;
        if (results.length == 1 && results[0] == PackageManager.PERMISSION_GRANTED
                && trustedForeground(request)) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            request.deny();
        }
    }

    private void cancelCaptureRequest() {
        if (pendingCapture != null) {
            PermissionRequest request = pendingCapture;
            pendingCapture = null;
            request.deny();
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (studio == null) {
            finish();
            return;
        }
        if (backPending) return;
        backPending = true;
        studio.evaluateJavascript("(function(){"
                        + "if(window.fretformBack && window.fretformBack())return true;"
                        + "if(location.hash==='#saved'||location.hash==='#tuner'){"
                        + "location.replace('#builder');return true;}return false;})()",
                handled -> {
                    backPending = false;
                    if (!"true".equals(handled) && !isFinishing()) finish();
                });
    }

    @Override
    protected void onStart() {
        super.onStart();
        started = true;
        if (studio != null) studio.onResume();
    }

    @Override
    protected void onStop() {
        started = false;
        cancelCaptureRequest();
        if (studio != null) {
            studio.evaluateJavascript("window.dispatchEvent(new Event('fretform:background'))", null);
            studio.onPause();
        }
        super.onStop();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        String url = studio == null ? null : studio.getUrl();
        if (url == null) return;
        String fragment = Uri.parse(url).getFragment();
        if ("saved".equals(fragment) || "tuner".equals(fragment)) {
            state.putString(ROUTE_STATE, "#" + fragment);
        }
    }

    private void showRecovery() {
        disposeStudio();
        LinearLayout recovery = new LinearLayout(this);
        recovery.setGravity(Gravity.CENTER);
        recovery.setOrientation(LinearLayout.VERTICAL);
        TextView message = new TextView(this);
        message.setText(R.string.failed_to_open);
        message.setTextSize(18);
        message.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        Button retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setOnClickListener(v -> openStudio(HOME));
        recovery.addView(message);
        recovery.addView(retry);
        surface.addView(recovery, new FrameLayout.LayoutParams(-1, -1));
    }

    private void disposeStudio() {
        cancelCaptureRequest();
        backPending = false;
        if (studio == null) return;
        WebView old = studio;
        studio = null;
        surface.removeView(old);
        old.destroy();
    }

    @Override
    protected void onDestroy() {
        disposeStudio();
        super.onDestroy();
    }
}
