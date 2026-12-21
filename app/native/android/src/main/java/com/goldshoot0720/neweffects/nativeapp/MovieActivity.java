package com.goldshoot0720.neweffects.nativeapp;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.PlayerView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Locale;

/** Play the selected illustrated film directly, without delegating a URL to another app. */
public final class MovieActivity extends Activity {
    private static final int INK = 0xff231f35, PURPLE = 0xff5944c6, PAPER = 0xfffaf9f6;
    private LinearLayout root, bar, details;
    private FrameLayout stage;
    private ScrollView scroll;
    private PlayerView video;
    private Button dub, retry;
    private ExoPlayer player;
    private JSONObject movies;
    private int language;
    private boolean fullscreen;

    private int dp(int n) {
        return Math.round(n * getResources().getDisplayMetrics().density);
    }

    private Button button(String text, Runnable action) {
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setText(text);
        button.setTextColor(PURPLE);
        button.setMinHeight(dp(48));
        button.setBackgroundTintList(ColorStateList.valueOf(0xffeeeafb));
        button.setOnClickListener(v -> action.run());
        return button;
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            movies = new JSONObject(getIntent().getStringExtra("movies"));
        } catch (JSONException error) {
            finish();
            return;
        }
        language = state == null ? getIntent().getIntExtra("language", 0) : state.getInt("language");
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(PAPER);
        MainActivity.applyInsets(root);
        setContentView(root);

        bar = new LinearLayout(this);
        bar.setPadding(dp(8), dp(4), dp(8), dp(4));
        bar.addView(button("返回片庫", this::finish));
        bar.addView(new View(this), new LinearLayout.LayoutParams(0, 0, 1));
        dub = button("", () -> new AlertDialog.Builder(this).setTitle("配音與字幕")
                .setSingleChoiceItems(MainActivity.LANGUAGES, language, (dialog, choice) -> {
                    dialog.dismiss();
                    if (choice == language) return;
                    language = choice;
                    load(player.getCurrentPosition(), player.getPlayWhenReady());
                }).show());
        bar.addView(dub);
        root.addView(bar);

        stage = new FrameLayout(this);
        stage.setBackgroundColor(Color.BLACK);
        root.addView(stage, new LinearLayout.LayoutParams(-1, 0));
        root.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> resize());
        video = new PlayerView(this);
        video.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        video.setShowNextButton(false);
        video.setShowPreviousButton(false);
        video.setFullscreenButtonClickListener(this::fullscreen);
        stage.addView(video, new FrameLayout.LayoutParams(-1, -1));
        retry = button("影片載入失敗，點此重試", () -> load(player.getCurrentPosition(), true));
        retry.setVisibility(View.GONE);
        stage.addView(retry, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        scroll = new ScrollView(this);
        details = new LinearLayout(this);
        details.setOrientation(LinearLayout.VERTICAL);
        details.setPadding(dp(16), dp(18), dp(16), dp(16));
        scroll.addView(details);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));

        player = new ExoPlayer.Builder(this).setSeekBackIncrementMs(5000)
                .setSeekForwardIncrementMs(5000).setAudioAttributes(AudioAttributes.DEFAULT, true)
                .setHandleAudioBecomingNoisy(true).build();
        video.setPlayer(player);
        player.addListener(new Player.Listener() {
            @Override public void onPlayerError(PlaybackException error) {
                retry.setVisibility(View.VISIBLE);
                video.hideController();
            }
            @Override public void onIsPlayingChanged(boolean playing) {
                video.setKeepScreenOn(playing);
            }
        });
        load(state == null ? 0 : state.getLong("position"), state == null);
        if (state != null && state.getBoolean("fullscreen")) fullscreen(true);
    }

    private void resize() {
        int width = root.getWidth() - root.getPaddingLeft() - root.getPaddingRight();
        int height = root.getHeight() - root.getPaddingTop() - root.getPaddingBottom();
        int h = fullscreen ? -1 : Math.min(width * 9 / 16, height / 2);
        if (stage.getLayoutParams().height != h) stage.setLayoutParams(new LinearLayout.LayoutParams(-1, h));
    }

    private void fullscreen(boolean show) {
        fullscreen = show;
        bar.setVisibility(show ? View.GONE : View.VISIBLE);
        scroll.setVisibility(show ? View.GONE : View.VISIBLE);
        root.setBackgroundColor(show ? Color.BLACK : PAPER);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), root);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (show) bars.hide(WindowInsetsCompat.Type.systemBars());
        else bars.show(WindowInsetsCompat.Type.systemBars());
        video.setFullscreenButtonState(show);
        resize();
    }

    private void load(long position, boolean play) {
        String code = MainActivity.CODES[language];
        JSONObject film = movies.optJSONObject(code);
        dub.setText(MainActivity.LANGUAGES[language] + " ▾");
        retry.setVisibility(View.GONE);
        player.setMediaItem(MediaItem.fromUri(film.optString("url")), position);
        player.prepare();
        player.setPlayWhenReady(play);

        details.removeAllViews();
        TextView title = new TextView(this);
        title.setText(getIntent().getStringExtra("title"));
        title.setTextSize(22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(INK);
        details.addView(title);
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView label = new TextView(this);
        label.setText("影片章節");
        label.setTextColor(INK);
        label.setTextSize(17);
        row.addView(label, new LinearLayout.LayoutParams(0, -2, 1));
        row.addView(button("其他版本", () -> {
            player.pause();
            startActivity(new Intent(this, PlayerActivity.class).putExtra("path",
                    "theater.html?lang=" + code + "#" + getIntent().getStringExtra("id")));
        }));
        details.addView(row);
        JSONArray chapters = film.optJSONArray("chapters");
        for (int i = 0; i < chapters.length(); i++) {
            JSONArray chapter = chapters.optJSONArray(i);
            long ms = chapter.optLong(0);
            Button jump = new Button(this, null, android.R.attr.borderlessButtonStyle);
            jump.setText(String.format(Locale.ROOT, "%d:%02d    %s", ms / 60000, ms / 1000 % 60, chapter.optString(1)));
            jump.setAllCaps(false);
            jump.setTextColor(PURPLE);
            jump.setTextSize(16);
            jump.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
            jump.setMinHeight(dp(48));
            jump.setOnClickListener(v -> {
                if (player.getPlayerError() != null) load(ms, true);
                else { player.seekTo(ms); player.play(); }
                video.showController();
            });
            details.addView(jump);
        }
    }

    @Override public void onBackPressed() {
        if (fullscreen) fullscreen(false);
        else super.onBackPressed();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("language", language);
        out.putBoolean("fullscreen", fullscreen);
        out.putLong("position", player.getCurrentPosition());
    }

    @Override protected void onPause() {
        if (player != null) player.pause();
        super.onPause();
    }

    @Override protected void onDestroy() {
        if (player != null) {
            video.setPlayer(null);
            player.release();
        }
        super.onDestroy();
    }
}
