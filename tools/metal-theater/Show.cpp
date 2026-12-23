#include "Players.hpp"
#include <sstream>
using std::cos;
using std::sin;

namespace {
bool oneOf(int n, std::initializer_list<int> list) {
  return std::find(list.begin(), list.end(), n) != list.end();
}
vector<string> lines(string s) {
  std::replace(s.begin(), s.end(), '|', '\n');
  std::istringstream in(s);
  vector<string> v;
  for (string line; std::getline(in, line);)
    if (!line.empty())
      v.push_back(line);
  return v;
}
struct Show : Cast {
  const Film &f;
  int frame, chapter = 0, cue = -1, cut = 0, k = 0;
  float W, X, v = 0, age = 0, pulse, local;
  const Cue *lyric = nullptr;
  Show(Draw &draw, const Film &film, int i)
      : Cast{draw, i / float(film.fps), 0, 0, film.id == "engagement"}, f(film), frame(i), W(f.width), X(W * .5f) {
    float bpm = f.id == "duet"         ? 130
                : f.id == "third-year" ? 101
                : f.id == "gemini"     ? 96
                : f.id == "lottery"    ? 174
                : f.id == "penguin"    ? 140
                : f.id == "taipei"     ? 90
                                       : 112.5;
    float off = f.id == "third-year" ? 23.04f : f.id == "gemini" ? .11f : f.id == "penguin" ? .26f : .41f;
    beat = f.bpm ? t * tau * f.bpm / 60 : (t - off) * tau * bpm / 60;
    pulse = std::pow(.5f + .5f * cos(beat), 4.f);
    level = f.amplitude[min(int(t * 30), int(f.amplitude.size()) - 1)];
    for (auto &c : f.cues) {
      if (i < c.a - 2)
        break;
      if (i < c.b) {
        lyric = &c;
        cue = int(&c - f.cues.data());
        break;
      }
    }
    while (chapter + 1 < int(f.chapters.size()) && t >= f.chapters[chapter + 1].first)
      chapter++;
    local = t - f.chapters[chapter].first;
    if (!f.shots.empty()) {
      while (cut + 2 < int(f.shots.size()) && t >= f.shots[cut + 1].first)
        ++cut;
      k = f.shots[cut].second;
      age = t - f.shots[cut].first;
      v = sat(age / (f.shots[cut + 1].first - f.shots[cut].first));
    } else {
      cut = int(local / 3.3f);
      v = fract(local / 3.3f);
      age = v * 3.3f;
    }
  }
  bool singing() const { return lyric && frame >= lyric->a && frame < lyric->b; }
  void lights(int n, Color c = Gold, bool rain = false) {
    for (int i = 0; i < n; i++) {
      float x = rnd(i + 338) * W + 26 * sin(t * .8f + 12 * i);
      float y = rain ? 800 * fract(rnd(i + 110) + t * (.1f + rnd(i) * .25f)) - 45
                     : 552 * fract(rnd(i + 110) - t * (.01f + rnd(i) * .027f));
      float q = .5f + .5f * sin(i + t * (1 + 4 * rnd(i)));
      if (rain) {
        d.push(x, y, 1, t * 2 + i);
        d.box(0, 0, 4 + 3 * sin(t * 6 + i), 11, i % 3 == 1 ? Rose : i % 3 == 2 ? Aqua : c, 1);
        d.pop();
      } else if (i % 6 == 0) {
        d.glow(x, y, 48, 48, c, q * .57);
        d.spark(x, y, 4 + q * 12, White, t * .35 + i);
      } else {
        d.glow(x, y, 16 + q * 19, 16 + q * 19, c, q * .36);
        d.disc(x, y, 1.5f + 2 * q, c);
      }
    }
  }
  void floor(float y, Color top, Color bottom) {
    d.box(X, (720 + y) * .5, W, 720 - y, top, 0, 0, Ink, bottom);
    for (int i = -12; i <= 12; i++)
      d.seg({X + i * 63, y}, {X + i * 167, 721}, 2, White, .14);
    for (float dy : {9, 24, 49, 86, 147, 239})
      d.seg({0, y + dy}, {W, y + dy}, 1.6, White, .22);
    for (int j = 0; j < 5; j++)
      d.glow(X + (j - 2) * W * .22f, y + 56, 110, 172, j % 2 ? Aqua : Gold, .19);
  }
  void marquee(int style) {
    bool retro = style == 1, neon = style == 2, puppet = style == 3;
    Color accent = neon ? Aqua : retro ? 0xffe499 : puppet ? 0xe99550 : 0xffc37f;
    auto &bg = d.put(5, {X, 360}, X, 360,
                     neon     ? 0x101445
                     : retro  ? 0x390f33
                     : puppet ? 0x160e22
                              : 0x161033,
                     neon     ? 0x783abb
                     : retro  ? 0xf1764b
                     : puppet ? 0x923840
                              : 0x974d9e,
                     neon ? 0x6fceff : 0xfdc689);
    bg.u = t * .62;
    bg.v = pulse;
    if (neon) {
      for (int j = 0; j < 6; j++) {
        d.push(X, 293, .88f + .055 * j, t * .08f + j * .11f);
        float r = 286 + 12 * j;
        for (int i = 0; i < 6; i++)
          d.seg(polar(i * Pi / 3, r), polar((i + 1) * Pi / 3, r), 5, j % 2 ? Aqua : Rose, .55);
        d.pop();
      }
      for (int j = 0; j < 32; j++) {
        float h = (28 + 158 * level) * (.35f + .65f * std::abs(sin(5 * t + j * 3.27f)));
        d.box(20 + 40 * j, 492 - h * .5, 23, h, j % 3 ? Aqua : Rose, 6, 0, Ink, 0, .47);
      }
    } else {
      float rx = .445 * W;
      for (int j = 0; j < 3; j++)
        d.arc(X, 468, rx + j * 18, 423 + j * 18, Pi, 2 * Pi, j == 1 ? 30 : 5, j == 1 ? Ink : accent, 80);
      for (int j = 0; j <= 50; j++) {
        float a = Pi + j * Pi / 50, x = X + (rx + 18) * cos(a), y = 468 + (423 + 18) * sin(a);
        bool on = fract(j * .2f - t * 1.35f) < .62;
        d.glow(x, y, on ? 59 : 25, on ? 59 : 25, accent, on ? .78 : .48);
        d.disc(x, y, on ? 7 : 5, on ? White : accent);
        d.disc(x, y, 2.4, White);
      }
      for (float s : {-1.f, 1.f}) {
        d.push(X + s * X, 0, 1, 0, 1, -s);
        Color cloth = retro ? 0xbf2738 : puppet ? 0x982339 : 0x582668;
        for (int i = 3; i >= 0; i--) {
          d.oval(-60 + 22 * i, -106, 190, 342, cloth, 4, accent, mix(cloth, Ink, .68));
          d.curve({110.f + 18 * i, -5}, {70.f + 12 * i, 199}, {8.f + 11 * i, 267}, 12, cloth);
        }
        d.poly({{0, 246}, {40, 248}, {109, 551}, {0, 583}}, cloth, 3, accent);
        d.seg({0, 242}, {43, 236}, 14, accent);
        d.seg({43, 236}, {54, 287}, 4, Gold);
        d.oval(54, 287, 7, 18, Gold);
        d.pop();
      }
      if (retro) {
        for (int j = 0; j < 44; j++) {
          float a = j * tau / 44;
          d.seg({X + 208 * cos(a), 314 + 208 * sin(a)}, {X + 233 * cos(a), 314 + 233 * sin(a)}, 8, Gold, .55);
        }
        d.arc(X, 314, 193, 193, 0, tau, 4, Gold, 64);
      }
    }
    floor(471, neon ? 0x453da5 : retro ? 0x962750 : 0x573670, 0x0f0c28);
    d.box(X, 466, W, 6, accent);
    d.glow(X, 468, W * .77, 32, accent, .63);
    lights(66, accent);
  }
  void sign(float x, float y, string s, float w, Color color = Gold, int font = 33) {
    d.box(x + 4, y + 6, w, 59, Ink, 29);
    d.box(x, y, w, 59, 0x281b41, 29, 3, color, 0x191636);
    d.spark(x - w * .5 + 26, y, 11, color, t * .7f);
    d.spark(x + w * .5 - 26, y, 11, color, -t * .7f);
    d.txt(s, x, y - 1, font, color, w - 77);
  }
  void finale(string title, string sub = "", float y = 554, float a = 1) {
    d.push(X, y, 1 + .025 * sin(t * 2), 0, a);
    d.glow(0, 15, X * 1.42, 191, 0x160b27, .91);
    d.txt(title, 0, 1, 69, Gold, W - 110);
    if (!sub.empty())
      d.txt(sub, 0, 71, 33, White, W - 130);
    d.pop();
  }
  void storyCaptions() {
    for (const auto &c : f.backing) {
      if (frame < c.a || frame >= c.b) continue;
      const float ms = 1000 * t;
      auto it = std::upper_bound(c.marks.begin(), c.marks.end(), ms);
      float fill = 0;
      if (it != c.marks.begin()) {
        float end = it == c.marks.end() ? c.b * 1000.f / f.fps : *it;
        float begin = *(it - 1);
        fill = (it - c.marks.begin() - 1 + sat((ms - begin) / (end - begin))) / c.marks.size();
      }
      d.push(X, 98, 1, Pi);
      d.put(7, {0, 0}, X, 98, 0x100c26);
      d.pop();
      const float advance = d.font.layout(c.line, 48, true).advance;
      const int size = min(48, int(48 * 1152 / advance));
      d.txt(c.line, X, 56, size, White, W - 128, Ink, fill, f.tint, true);
      d.txt(c.extra, X, 111, int(.88 * size), 0xfff4da, W - 128);
      break;
    }
    const int credits = max(f.cues.back().b + 6, f.backing.back().b);
    if (singing() || frame >= credits)
      d.put(7, {X, 610}, X, 110, 0x100c26);
    if (singing()) d.txt(lyric->line, X, 639, 51, White, W - 128);
    if (frame >= credits) finale(f.endTitle, f.credit, 576, sat((frame - credits) / 15.f));
  }
  void captions() {
    if (f.id == "yearbook-talk" && frame < f.cues.at(1).a) {
      d.put(7, {X, 433}, X, 287, 0x100c26);
      d.txt(f.welcome, X, 383, 26, Gold, 600);
      d.txt(f.title, X, 478, 83, White, 1110);
      for (float side : {-1.f, 1.f}) {
        auto cord = [side, this](float u) {
          return P{X + side * (26 + 300 * u), 569 + 11 * sin(u * tau) + 10 * u};
        };
        for (int j = 0; j < 32; j++) d.seg(cord(j / 32.f), cord((j + 1) / 32.f), 3, 0xff796b);
        d.push(X + side * 13, 569, 1, -.14f * side);
        d.box(0, 0, 26, 28, 0x382133, 3, 3, Gold);
        d.pop();
      }
      d.box(X + 13, 562, 5, 18, 0xff796b);
      return;
    }
    if (frame < f.openingEnd) {
      d.put(7, {X, 447}, X, 273, 0x100c26);
      d.txt(f.welcome, X, 295, 28, Gold, W - 130);
      d.txt(f.title, X, 393, 92, White, W - 130);
      d.box(X, 476, 610, 2, 0xe5ab8b);
      for (int i = 1; i <= 3; ++i) {
        const auto &row = f.cues.at(i);
        d.txt(row.line, X, 540 + 51 * (i - 1), 37, frame >= row.a && frame < row.b ? Gold : White, W - 120);
      }
      return;
    }
    for (const auto &card : f.cards) {
      if (frame < card.a || frame >= card.b) continue;
      d.put(7, {X, 586}, X, 134, 0x100c26);
      const bool teaser = !f.continueText.empty() && (&card == &f.cards[0] || &card == &f.cards[2]);
      if (teaser && singing() && lyric->line == f.continueText)
        d.txt(lyric->line, X, 666, 33, White, W - 115);
      d.txt(card.extra, X, teaser ? 491 : 530, 32, Gold, W - 150);
      d.txt(card.line, X, teaser ? 566 : 608, 76, White, W - 150);
      return;
    }
    if (!lyric)
      return;
    const auto &c = *lyric;
    if (f.id == "engagement" || f.id == "yearbook-talk") {
      const auto rows = lines(c.line);
      const bool two = rows.size() == 2;
      d.put(7, {X, 602}, X, 118, 0x100c26);
      d.txt(c.extra, X, two ? 537 : 572, 30,
            (c.who == "P" || c.who == "N") ? Gold : c.who == "F" ? Aqua : c.who == "J" ? 0xb7cfff : 0xffb8c4, 240);
      for (int i = 0; i < int(rows.size()); ++i)
        d.txt(rows[i], X, two ? 594 + i * 55 : 635, two ? 43 : 46, White, W - 115);
      return;
    }
    bool ja = f.id == "third-year", spoken = f.id == "exam";
    auto parts = lines(c.line);
    if (ja)
      parts.push_back(c.extra);
    int n = int(parts.size());
    float spacing = spoken ? 38 : n > 2 ? 44 : 57;
    int sz = spoken ? 32 : ja ? 49 : n > 2 ? 38 : n == 2 ? 46 : 54;
    float y0 = (n == 1 ? 630 : 661) - (n - 1) * spacing;
    d.put(7, {X, (720 + y0 - 122) * .5f}, X, (720 - y0 + 122) * .5f, 0x100c26);
    Color accent = ja && c.who == "F" ? Aqua : f.id == "gemini" ? 0x96ffef : 0xffdc76;
    if (spoken && !c.extra.empty()) {
      auto note = lines(c.extra);
      d.box(210, 77, 368, 118, 0x1b2037, 16, 3, Gold);
      for (int i = 0; i < int(note.size()); i++)
        d.txt(note[i], 210, 41 + i * 35, 26, i ? White : Gold, 338);
    }
    float p = sat((frame - c.a + .65f) / (c.b - c.a));
    int chars = 0, prev = 0;
    for (int j = 0; j < (ja ? 1 : n); ++j)
      chars += int(d.font.layout(parts[j], sz, ja).offsets.size()) - 1;
    for (int j = 0; j < n; j++) {
      int size = (ja && j == 1) ? 41 : sz;
      const auto &g = d.font.layout(parts[j], size, ja && j == 0);
      int last = int(g.offsets.size()) - 1;
      float pos = std::clamp(max(.08f, p * chars) - prev, 0.f, float(last));
      if (!c.marks.empty() && n == 1) {
        int idx = 0;
        while (idx + 1 < int(c.marks.size()) && frame >= c.marks[idx + 1])
          ++idx;
        int end = idx + 1 < int(c.marks.size()) ? c.marks[idx + 1] : c.b;
        pos = min(float(last),
                  idx + .09f + .91f * sat((frame - c.marks[idx] + .5f) / max(1, end - c.marks[idx])));
      }
      int index = min(int(pos), last - 1);
      float fraction = last > 0 ? std::lerp(g.offsets[index], g.offsets[index + 1], pos - index) : 0;
      float width = min(W - 105, g.advance);
      float y = y0 + j * spacing;
      if (j == 0 && !spoken) {
        for (float s : {-1.f, 1.f})
          d.spark(X + s * (width * .5 + 29), y, 9 + 4 * pulse, accent, .15);
      }
      d.txt(parts[j], X, y, size, j && ja ? 0xffefd8 : White, W - 105, 0x100b21,
            spoken || (ja && j == 1) ? 0 : fraction, accent, ja && j == 0);
      prev += last;
    }
  }
  void duet(bool third);
  void gemini();
  void lottery();
  void taipei();
  void penguin();
  void exam();
  void episode();
  void yearbookCast();
  // Stage coordinates and absolute timing match drawTheaterDetails in the web player.
  void details() {
    for (const auto &event : f.details) {
      if (t < event.start || t >= event.end) continue;
      float fade = min(1.f, 3 * min(t - event.start, event.end - t));
      for (int i = 0; i < 8; i++) {
        float u = fract((t - event.start) * .34f + i * .373f), side = i % 2 ? -1 : 1;
        float x = X + side * (X - 84 + 42 * sin(i * 4 + u * 6));
        float y = 310 + event.direction * (u - .5f) * 412;
        float z = (.65f + .18f * (i % 3)) * sin(Pi * u) * fade;
        if (z < .01f) continue;
        d.push(x, y, z, side * (.57f * sin(i + u * 6) + .14f));
        for (const auto &p : event.parts) {
          if (p.radius < 0) d.oval(p.x, p.y, p.w / 2, p.h / 2, p.color);
          else d.box(p.x, p.y, p.w, p.h, p.color, p.radius);
        }
        d.pop();
      }
    }
  }
  void route() {
    int leg = chapter == 3 ? 0 : chapter == 5 ? 1 : chapter == 7 ? 2 : 3;
    float p = leg == 3 ? .6f + .4f * sat((t - 104.43f) / 34) : .2f * (leg + sat(local / 10));
    auto point = [](float u) -> P { return {260*u, 17*sin(u*12) - 9*sin(u*19)}; };
    d.push(934, 80);
    d.box(138, 2, 329, 90, Ink, 22, 0, Ink, 0, .88);
    for (int i = 0; i < 40; i++)
      d.seg(point(i/40.f), point((i+1)/40.f), 5, i+1 <= p*40 ? Gold : 0x8195af);
    for (int i = 0; i < 4; i++) {
      P a = point(.2f*i);
      d.disc(a.x, a.y, 6, White);
    }
    d.seg(point(1), {260,-30}, 3, White);
    for (int i = 0; i < 12; i++)
      d.box(263 + i%4*7, -27 + i/4*7, 7, 7, (i+i/4)%2 ? Ink : White);
    P car = point(p);
    d.disc(car.x, car.y, 11 + 2*sin(9*t), Gold, 3);
    d.disc(car.x, car.y, 5, 0x227d80);
    d.pop();
  }
  void illustrated() {
    const auto &starts = f.panels;
    auto next = std::upper_bound(starts.begin(), starts.end(), frame);
    const auto &shot = f.camera.at(next - starts.begin() - 1);
    const int start = *(next - 1), end = next == starts.end() ? int(ceil(f.length * f.fps)) : *next;
    age = (frame - start) / float(f.fps);
    const float scale = std::lerp(shot.from, shot.to, smooth((frame - start) / float(end - start)));
    d.paintingIndex = shot.index;
    auto &image = d.put(8, {X, 360}, X, 360, 0);
    image.u = shot.left + shot.width * (1 - scale) * shot.x;
    image.v = shot.top + shot.height * (1 - scale) * shot.y;
    image.w = shot.width * scale;
    image.h = shot.height * scale;
    lights(14, Gold);
    if (t < 4 && !lyric && !f.cues.empty() && frame < f.cues.front().a - 2) {
      d.put(7, {X, 600}, X, 120, 0x100c26);
      d.txt(f.title, X, 614, 65, White, W - 130);
    }
  }
  void album() {
    const int elapsed = frame - f.albumStart;
    const int page = min(elapsed / f.albumStep, (int(f.album.size()) - 1) / 2);
    const int first = 2 * page, count = min(2, int(f.album.size()) - first);
    d.box(X, 360, W, 720, 0x382033, 0, 0, Ink, 0x110f20);
    for (int j = 0; j < 52; ++j)
      d.oval((353 * j + 24) % 1280, fmod(271 * j + 1440 - elapsed * (.13f + (j % 5) * .08f), 720.f),
             1.6f, 1.6f, Gold, 0, Ink, 0, .33f);
    const bool showCast = frame < f.castEnd;
    const float titleY = showCast && !f.albumSubtitle.empty() ? 53 : 88;
    if (showCast)
      for (int j = 0; j < int(f.albumSubtitle.size()); ++j)
        d.txt(f.albumSubtitle[j], X, 111 + j * 41, 32, 0xffe3bd, W - 110);
    d.txt(f.albumTitle, X, titleY, 56, 0xfff2d9, 700);
    for (int side : {-1, 1}) d.box(X + side * (f.wideTitle ? 475 : 273), titleY, f.wideTitle ? 190 : 250, 1.5f, 0xcc9671);
    if (f.album.empty() && f.id == "yearbook-talk") {
      yearbookCast();
    } else if (f.album.empty()) {
      const int cast[] = {Kitty, Whale, Feng, Sun, Penguin, Dragon};
      for (int j = 0; j < 6; ++j) {
        float scale = cast[j] == Penguin ? .68f : .85f;
        player(cast[j], 135 + 202*j, 512 - 268*scale, scale, Hold, false, j < 3 ? 1 : -1, false, j*.8f);
      }
    }
    for (int j = 0; j < count; ++j) {
      const auto &photo = f.album.at(first + j);
      (j ? d.secondPaintingIndex : d.paintingIndex) = photo.index;
      const int side = count == 1 ? 0 : (j ? 1 : -1);
      d.push(X + 298 * side, 361, 1, .023f * side);
      d.box(0, 0, 562, 324, 0xfff6e6);
      auto &quad = d.put(8 + j, {0, 0}, 272, 153, 0);
      quad.u = photo.left;
      quad.v = photo.top;
      quad.w = photo.width;
      quad.h = photo.height;
      d.pop();
    }
    d.txt(showCast ? f.castHeading : f.writer, X, 580, 38, 0xfff3df, W - 115);
    const bool showVoice = !showCast && !f.voiceCredit.empty();
    d.txt(showCast ? f.castLine : f.production, X, showVoice ? 628 : 643, 31, 0xf6cca8, W - 110);
    if (showVoice) d.txt(f.voiceCredit, X, 675, 31, 0xf6cca8, W - 110);
    const float edge = min(elapsed, int(f.length * f.fps) - frame) / 10.f;
    d.box(X, 360, W, 720, 0x110f20, 0, 0, Ink, 0, 1 - sat(edge));
  }
  void yearbookNotes() {
    // Same theatre curtain and golden star as the live Canvas player.
    d.push(33, 29, frame < f.cues.at(1).a ? 1.f : .78f);
    d.box(32, 30, 64, 60, 0x25101e, 13, 2, 0xffdb89);
    for (float side : {-1.f, 1.f}) {
      d.push(32, 0, 1, 0, 1, side);
      d.poly({{1, 4}, {22, 5}, {28, 11}, {28, 56}, {15, 56}, {22, 38}, {9, 24}}, 0xc33849);
      d.box(24, 38, 10, 3, 0xffdb89);
      d.pop();
    }
    d.spark(32, 32, 14, 0xffdb89);
    d.txt("鋒兄劇場", 162, 27, 40, 0xfff5da, 164);
    d.box(162, 53, 162, 2, 0xffdb89);
    d.pop();
    if (chapter != 3 && chapter != 4) return;
    // Keep the selected pairs on screen during the pauses between speakers.
    int line = -1;
    for (const auto &row : f.cues) {
      if (row.a > frame) break;
      if (row.a >= f.panels.at(14)) ++line;
    }
    if (line < 0) return;
    if (line < 3) {
      sign(X, 55, "{5, 12} = {12, 5}", 536, Gold, 33);
      return;
    }
    sign(X, 55, "C(4, 2) = 6", 334, Gold, 36);
    const char *pairs[] = {"5，12", "5，18", "5，23", "12，18", "12，23", "18，23"};
    const int count = line == 3 ? 0 : line == 4 ? 3 : line == 5 ? 5 : 6;
    for (int i = 0; i < count; ++i) {
      float x = X + (i - 2.5f) * 170;
      bool crossed = (i == 1 && line >= 8) || (i == 4 && line >= 9);
      d.box(x, 132, 158, 60, crossed ? 0xd3c2b7 : 0xfff2ce, 6, 2);
      d.txt(pairs[i], x, 132, 32, Ink, 138, 0xfff2ce);
      if (crossed) d.seg({x - 62, 147}, {x + 62, 117}, 5, 0xb33439);
    }
  }
  void run() {
    if (f.albumStep > 0 && frame >= f.albumStart) {
      album();
      return;
    }
    if (!f.camera.empty())
      illustrated();
    else if (!f.scenes.empty())
      episode();
    else if (f.id == "third-year" || f.id == "duet")
      duet(f.id == "third-year");
    else if (f.id == "gemini")
      gemini();
    else if (f.id == "lottery")
      lottery();
    else if (f.id == "taipei")
      taipei();
    else if (f.id == "penguin")
      penguin();
    else if (f.id == "exam")
      exam();
    else
      throw std::runtime_error("Unknown show");
    if (f.id == "exam" && oneOf(chapter, {3, 5, 7, 9, 10}) && t < 141.2f) {
      route();
      if (!f.camera.empty()) {
        int rank = chapter == 3 ? 7 : chapter == 5 ? 5 : chapter == 7 ? 3 : t < 109.5 ? 3 : t < 138 ? 2 : 1;
        sign(213, 74, "資訊處理　No. " + std::to_string(rank), 356, Gold, 31);
      }
    }
    if (f.camera.empty() && age < .105f && t > .5f)
      d.box(X, 360, W, 720, White, 0, 0, Ink, 0, .11f * (1 - age / .105f));
    details();
    auto &filter = d.put(6, {X, 360}, X, 360, 0);
    filter.u = t;
    if (f.id == "yearbook-talk") yearbookNotes();
    if (!f.backing.empty()) storyCaptions();
    else if (!f.illustration) captions();
    if (!f.voiceCredit.empty() && !f.cues.empty()) {
      const bool rally = f.id == "exam";
      if (frame >= (rally ? f.cues.back().a : f.cues.back().b)) {
        const float x = rally ? 1000 : X, y = rally ? 46 : 68;
        d.box(x, y, 460, 56, 0x171125, 12, 0, Ink, 0, .91f);
        d.txt(f.voiceCredit, x, y + 1, 29, 0xffdfaa, 430);
      }
    }
    d.box(X, 360, W, 720, 0x090619, 0, 0, Ink, 0, 1 - smooth((f.length - t) / .68f));
  }
};
#include "Concerts.hpp"
#include "Festival.hpp"
#include "Taipei.hpp"
#include "Rally.hpp"
#include "Cards.hpp"
#include "Episodes.hpp"
} // namespace
void compose(Draw &d, const Film &f, int frame) {
  Show(d, f, frame).run();
}
