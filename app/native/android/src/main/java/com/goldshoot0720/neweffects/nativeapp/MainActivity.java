package com.goldshoot0720.neweffects.nativeapp;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final int INK = 0xff231f35, ACCENT = 0xff5944c6, PAPER = 0xfffaf9f6;
    static final String[] LANGUAGES = {"國語", "台語", "客語", "英語", "日語", "粵語"};
    static final String[] CODES = {"zh-TW", "nan", "hak", "en", "ja", "yue"};
    private static final String[][] LINKS = {
        {"歌詞 PV", "pv.html"}, {"人物 PV", "pv.html?mode=characters"},
        {"鋒兄音樂劇場", "theater.html#music"}, {"鋒兄劇場", "theater.html#story"},
        {"角色圖鑑", "characters.html"}, {"人物切圖", "cast.html"}, {"關於 NewEffects", "about.html"}
    };
    private JSONArray books;
    private SharedPreferences prefs;
    private int bookIndex = -1;
    private boolean comic;
    private LinearLayout root;
    private ScrollView scroll;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getPreferences(MODE_PRIVATE);
        if (state != null) {
            bookIndex = state.getInt("book", -1);
            comic = state.getBoolean("comic");
        }
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                getAssets().open("library.json"), StandardCharsets.UTF_8))) {
            StringBuilder json = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) json.append(line);
            books = new JSONArray(json.toString());
        } catch (IOException | JSONException e) {
            setContentView(label("無法載入離線書庫。", 18, false));
            return;
        }
        root = box(false);
        root.setBackgroundColor(PAPER);
        applyInsets(root);
        setContentView(root);
        render();
        if (state != null) {
            int y = state.getInt("offset");
            scroll.post(() -> scroll.scrollTo(0, y));
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putInt("book", bookIndex);
        state.putBoolean("comic", comic);
        if (scroll != null) state.putInt("offset", scroll.getScrollY());
        super.onSaveInstanceState(state);
    }

    @Override public void onBackPressed() {
        if (bookIndex >= 0) open(-1, false);
        else super.onBackPressed();
    }

    static void applyInsets(View root) {
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            int darkIcons = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.view.WindowInsetsController controller = v.getWindowInsetsController();
                if (controller != null) controller.setSystemBarsAppearance(darkIcons, darkIcons);
                android.graphics.Insets bars = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private LinearLayout box(boolean horizontal) {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(horizontal ? LinearLayout.HORIZONTAL : LinearLayout.VERTICAL);
        layout.setGravity(horizontal ? Gravity.CENTER_VERTICAL : Gravity.TOP);
        return layout;
    }

    private void column(LinearLayout row, View view) {
        row.addView(view, new LinearLayout.LayoutParams(0, -2, 1));
    }

    private TextView label(String text, int sp, boolean heading) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(sp);
        view.setTextColor(heading ? INK : 0xff574f66);
        if (heading) view.setTypeface(Typeface.DEFAULT_BOLD);
        view.setPadding(dp(4), dp(7), dp(4), dp(7));
        return view;
    }

    private Button button(String title, boolean primary, Runnable action) {
        Button b = new Button(this);
        b.setText(title);
        b.setAllCaps(false);
        b.setTextSize(15);
        b.setMinWidth(0);
        b.setMinHeight(dp(48));
        b.setPadding(dp(8), dp(8), dp(8), dp(8));
        b.setTextColor(primary ? 0xffffffff : ACCENT);
        b.setBackgroundTintList(ColorStateList.valueOf(primary ? ACCENT : 0xffeeeafb));
        b.setOnClickListener(v -> action.run());
        return b;
    }

    private ImageView artwork(JSONObject panel) {
        ImageView image = new ImageView(this) {
            @Override protected void onMeasure(int width, int height) {
                int w = MeasureSpec.getSize(width);
                setMeasuredDimension(w, Math.round(w * 9f / 16));
            }
        };
        image.setScaleType(ImageView.ScaleType.CENTER_CROP);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(0xffeeeafb);
        shape.setCornerRadius(dp(12));
        image.setBackground(shape);
        image.setClipToOutline(true);
        try (InputStream input = getAssets().open(panel.optString("file"))) {
            Bitmap sheet = BitmapFactory.decodeStream(input);
            if (sheet == null) throw new IOException("Invalid image");
            int w = sheet.getWidth(), h = sheet.getHeight();
            int x = (int)(w * panel.optDouble("x")), y = (int)(h * panel.optDouble("y"));
            Bitmap art = Bitmap.createBitmap(sheet, x, y,
                    (int)(w * panel.optDouble("w")), (int)(h * panel.optDouble("h")));
            if (art != sheet) sheet.recycle();
            image.setImageBitmap(art);
        } catch (IOException e) {
            image.setVisibility(View.GONE);
            Toast.makeText(this, "插圖無法載入", Toast.LENGTH_SHORT).show();
        }
        return image;
    }

    private void online(String path) {
        startActivity(new Intent(this, PlayerActivity.class)
                .putExtra("path", path).putExtra("reading", bookIndex >= 0));
    }

    private void open(int index, boolean asComic) {
        bookIndex = index;
        comic = asComic;
        render();
    }

    private void render() {
        root.removeAllViews();
        int width = getResources().getConfiguration().screenWidthDp;
        int inset = dp(Math.max(14, (width - (bookIndex < 0 || comic ? 1080 : 720)) / 2));
        LinearLayout header = box(true);
        header.setPadding(dp(12), dp(4), dp(12), dp(4));
        root.addView(header);
        scroll = new ScrollView(this);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout body = box(false);
        body.setPadding(inset, dp(6), inset, dp(22));
        scroll.addView(body);
        if (bookIndex < 0) shelf(header, body, width >= 720);
        else reader(header, body, width >= 720);
    }

    private void shelf(LinearLayout header, LinearLayout body, boolean wide) {
        LinearLayout brand = box(false);
        brand.addView(label("NewEffects", 20, true));
        TextView version = label("v" + BuildConfig.VERSION_NAME, 13, false);
        version.setPadding(dp(4), 0, 0, dp(4));
        brand.addView(version);
        column(header, brand);
        int language = prefs.getInt("language", 0);
        header.addView(button("影片  " + LANGUAGES[language] + " ▾", false, () ->
            new AlertDialog.Builder(this).setTitle("影片語言")
                .setItems(LANGUAGES, (dialog, choice) -> {
                    prefs.edit().putInt("language", choice).apply();
                    render();
                }).show()));
        body.addView(label("鋒兄劇場", 30, true));
        body.addView(label("小說與漫畫可離線閱讀。影片和朗讀需連網。", 15, false));
        LinearLayout cards = box(wide);
        cards.setGravity(Gravity.TOP);
        body.addView(cards);
        for (int i = 0; i < books.length(); i++) {
            final int index = i;
            JSONObject book = books.optJSONObject(i);
            JSONArray pages = book.optJSONArray("pages");
            String id = book.optString("id");
            LinearLayout card = box(false);
            card.setPadding(dp(5), dp(14), dp(5), dp(16));
            if (wide) column(cards, card);
            else cards.addView(card);
            card.addView(artwork(pages.optJSONObject(0).optJSONArray("panels")
                    .optJSONObject(id.equals("engagement") ? 3 : 0)));
            card.addView(label(book.optString("title"), 20, true));
            card.addView(label("小說 " + pages.length() + " 章　全彩漫畫 " + pages.length() + " 頁", 15, false));
            LinearLayout actions = box(true);
            column(actions, button("播放影片", true, () ->
                    startActivity(new Intent(this, MovieActivity.class)
                        .putExtra("title", book.optString("title")).putExtra("id", id)
                        .putExtra("language", language).putExtra("movies", book.optString("movies")))));
            column(actions, button("小說", false, () -> open(index, false)));
            column(actions, button("漫畫", false, () -> open(index, true)));
            card.addView(actions);
        }
        body.addView(label("線上片庫", 22, true));
        for (int i = 0; i < LINKS.length; i += 2) {
            LinearLayout row = box(true);
            for (int j = i; j < Math.min(i + 2, LINKS.length); j++) {
                String[] link = LINKS[j];
                column(row, button(link[0], false, () -> online(link[1])));
            }
            body.addView(row);
        }
    }

    private void turn(String id, int index) {
        prefs.edit().putInt(id, index).apply();
        render();
    }

    private void reader(LinearLayout header, LinearLayout body, boolean wide) {
        JSONObject book = books.optJSONObject(bookIndex);
        String id = book.optString("id");
        JSONArray pages = book.optJSONArray("pages");
        int index = Math.min(prefs.getInt(id, 0), pages.length() - 1);
        JSONObject chapter = pages.optJSONObject(index);
        JSONArray panels = chapter.optJSONArray("panels");
        String unit = comic ? "頁" : "章";
        String mode = comic ? "comic" : "novel";
        column(header, button("書架", false, () -> open(-1, false)));
        column(header, button(comic ? "讀小說" : "看漫畫", false, () -> open(bookIndex, !comic)));
        column(header, button("線上朗讀", true, () -> online("theater.html?autoplay=1&version=" + mode + "&page=" + (index+1) + "#" + id)));
        LinearLayout options = box(true);
        String[] titles = new String[pages.length()];
        for (int i = 0; i < titles.length; i++) titles[i] = (i+1) + "　" + pages.optJSONObject(i).optString("title");
        column(options, button("目錄　" + titles[index] + " ▾", false, () ->
            new AlertDialog.Builder(this).setTitle(book.optString("title"))
                .setItems(titles, (dialog, choice) -> turn(id, choice)).show()));
        int size = prefs.getInt("size", 20);
        if (!comic) options.addView(button("字級 " + size, false, () ->
            new AlertDialog.Builder(this).setTitle("字級")
                .setItems(new String[]{"17", "20", "23", "26"}, (dialog, choice) -> {
                    prefs.edit().putInt("size", 17 + 3 * choice).apply();
                    render();
                }).show()));
        body.addView(options);
        body.addView(label(chapter.optString("title"), 28, true));
        if (comic) {
            LinearLayout row = null;
            for (int i = 0; i < panels.length(); i++) {
                if (!wide || i % 2 == 0) {
                    row = box(true);
                    row.setGravity(Gravity.TOP);
                    body.addView(row);
                }
                JSONObject panel = panels.optJSONObject(i);
                LinearLayout frame = box(false);
                frame.setPadding(dp(5), dp(10), dp(5), dp(8));
                column(row, frame);
                frame.addView(artwork(panel));
                frame.addView(label(panel.optString("words").replace('›', '　'), 18, true));
            }
            if (wide && panels.length() % 2 == 1) column(row, new View(this));
        } else {
            body.addView(artwork(panels.optJSONObject(0)));
            TextView text = label(chapter.optString("prose").replace("\n", "\n\n"), size, false);
            text.setTypeface(Typeface.SERIF);
            text.setTextColor(INK);
            text.setLineSpacing(dp(6), 1.12f);
            text.setTextIsSelectable(true);
            body.addView(text);
        }
        if (chapter.has("ending")) body.addView(label(chapter.optString("ending"), 24, true));
        LinearLayout footer = box(true);
        footer.setPadding(dp(12), dp(4), dp(12), dp(4));
        Button prev = button("上一" + unit, false, () -> turn(id, index - 1));
        prev.setEnabled(index != 0);
        if (index == 0) prev.setAlpha(0.45f);
        column(footer, prev);
        TextView count = label((index+1) + " / " + pages.length(), 16, false);
        count.setGravity(Gravity.CENTER);
        column(footer, count);
        column(footer, button(index+1 == pages.length() ? "回到開頭" : "下一" + unit, true,
                () -> turn(id, (index + 1) % pages.length())));
        root.addView(footer);
    }
}
