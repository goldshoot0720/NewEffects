package com.goldshoot0720.neweffects.nativeapp;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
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
import android.widget.ProgressBar;
import android.widget.TextView;

/** Host the same synchronized player as the desktop client, inside the Android task. */
public final class PlayerActivity extends Activity {
    private static final String HOST = "neweffects.vercel.app";
    private WebView player;
    private LinearLayout bar;
    private FrameLayout stage;
    private TextView failure;
    private ProgressBar progress;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback exitFullscreen;
    private String source;

    private boolean trusted(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private Button button(String name) {
        Button button = new Button(this);
        button.setText(name);
        button.setAllCaps(false);
        button.setTextColor(0xff5944c6);
        button.setBackgroundTintList(ColorStateList.valueOf(0xffeeeafb));
        return button;
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        source = "https://" + HOST + "/" + getIntent().getStringExtra("path");
        if (!trusted(Uri.parse(source))) { finish(); return; }
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xfffaf9f6);
        MainActivity.applyInsets(root);
        bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        int inset = Math.round(getResources().getDisplayMetrics().density * 8);
        bar.setPadding(inset, 0, inset, 0);
        Button back = button(getIntent().getBooleanExtra("reading", false) ? "返回閱讀" : "返回片庫");
        back.setOnClickListener(v -> finish());
        bar.addView(back);
        TextView heading = new TextView(this);
        heading.setText("NewEffects");
        heading.setTextColor(0xff231f35);
        heading.setTextSize(17);
        heading.setGravity(Gravity.CENTER);
        bar.addView(heading, new LinearLayout.LayoutParams(0, -2, 1));
        Button reload = button("重新載入");
        reload.setOnClickListener(v -> {
            if (failure.getVisibility() == View.VISIBLE) player.loadUrl(source);
            else player.reload();
        });
        bar.addView(reload);
        root.addView(bar);
        stage = new FrameLayout(this);
        root.addView(stage, new LinearLayout.LayoutParams(-1, 0, 1));
        player = new WebView(this);
        stage.addView(player);
        failure = new TextView(this);
        failure.setGravity(Gravity.CENTER);
        failure.setText("載入失敗，請檢查網路連線後重新載入。");
        failure.setVisibility(View.GONE);
        stage.addView(failure);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        stage.addView(progress, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));
        setContentView(root);

        WebSettings settings = player.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        player.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return request.isForMainFrame() && !trusted(request.getUrl());
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                failure.setVisibility(View.GONE);
                view.setVisibility(View.VISIBLE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) showFailure();
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest req, WebResourceResponse response) {
                if (req.isForMainFrame()) showFailure();
            }
        });
        player.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int percent) {
                progress.setProgress(percent);
                progress.setVisibility(percent == 100 ? View.GONE : View.VISIBLE);
            }
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullscreen != null) { callback.onCustomViewHidden(); return; }
                fullscreen = view;
                exitFullscreen = callback;
                bar.setVisibility(View.GONE);
                view.setBackgroundColor(Color.BLACK);
                stage.addView(view, new FrameLayout.LayoutParams(-1, -1));
            }
            @Override public void onHideCustomView() { closeFullscreen(); }
        });
        player.loadUrl(source);
    }

    private void showFailure() {
        closeFullscreen();
        player.setVisibility(View.GONE);
        failure.setVisibility(View.VISIBLE);
    }

    private void closeFullscreen() {
        if (fullscreen == null) return;
        stage.removeView(fullscreen);
        fullscreen = null;
        bar.setVisibility(View.VISIBLE);
        WebChromeClient.CustomViewCallback callback = exitFullscreen;
        exitFullscreen = null;
        callback.onCustomViewHidden();
    }

    @Override public void onBackPressed() {
        if (fullscreen != null) closeFullscreen();
        else finish();
    }

    @Override protected void onPause() {
        if (player != null) {
            player.evaluateJavascript("document.querySelectorAll('audio,video').forEach(m => m.pause())", null);
            player.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (player != null) player.onResume();
    }

    @Override protected void onDestroy() {
        if (player != null) {
            closeFullscreen();
            player.stopLoading();
            stage.removeView(player);
            player.destroy();
        }
        super.onDestroy();
    }
}
