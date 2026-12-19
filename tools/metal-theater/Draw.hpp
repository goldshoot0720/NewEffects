#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>
#include <stdexcept>
#include <numbers>
using std::max;
using std::min;
using std::string;
using std::vector;
using Color = uint32_t;
constexpr float Pi = std::numbers::pi_v<float>, tau = 2 * Pi;
constexpr Color Ink = 0x211932, White = 0xfff9e9, Gold = 0xffd36b, Rose = 0xff537a, Aqua = 0x62f2e7;
inline float sat(float a) {
  return std::clamp(a, 0.f, 1.f);
}
inline float smooth(float a) {
  a = sat(a);
  return a * a * (3 - 2 * a);
}
inline float fract(float a) {
  return a - std::floor(a);
}
inline float rnd(int i) {
  uint32_t x = uint32_t(i) * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28) + 4)) ^ x) * 277803737u;
  return float((x >> 8) & 0xffffff) / 16777216;
}
inline Color mix(Color a, Color b, float t) {
  Color r = 0;
  for (int i : {0, 8, 16})
    r |= int(((a >> i) & 255) * (1 - t) + ((b >> i) & 255) * t + .5f) << i;
  return r;
}
struct P {
  float x = 0, y = 0;
  constexpr P() = default;
  template <class X, class Y> constexpr P(X x, Y y) : x(float(x)), y(float(y)) {}
  P operator+(P b) const { return {x + b.x, y + b.y}; }
  P operator-(P b) const { return {x - b.x, y - b.y}; }
  P operator*(float a) const { return {x * a, y * a}; }
  float len() const { return std::sqrt(x * x + y * y); }
};
inline P polar(float t, float l) {
  return {std::cos(t) * l, std::sin(t) * l};
}
struct GlyphRun {
  float u, v, w, h, advance;
  vector<float> offsets;
};
struct Typography {
  virtual const GlyphRun &layout(const string &, int, bool) = 0;
};
struct Pose {
  P origin, ex = {1, 0}, ey = {0, 1};
  float opacity = 1;
  P vector(P p) const { return ex * p.x + ey * p.y; }
  P map(P p) const { return origin + vector(p); }
};
// Same 80-byte layout as Instance in Stage.metal. Coordinates are logical points.
struct alignas(16) Shape {
  P center, axisX, axisY, extent;
  float radius, stroke, alpha, progress;
  uint32_t kind, top, bottom, line;
  float u, v, w, h;
};
static_assert(sizeof(Shape) == 80);
struct Draw {
  Typography &font;
  int paintingIndex = 0, secondPaintingIndex = 0;
  vector<Shape> shapes;
  vector<Pose> stack;
  Pose m;
  Draw(Typography &f) : font(f) {
    shapes.reserve(12000);
    stack.reserve(32);
  }
  void push(float x = 0, float y = 0, float scale = 1, float r = 0, float opacity = 1, float mirror = 1) {
    stack.push_back(m);
    P a = polar(r, scale);
    m = {m.map({x, y}), m.vector(a) * mirror, m.vector({-a.y, a.x}), m.opacity * opacity};
  }
  void pop() {
    m = stack.back();
    stack.pop_back();
  }
  Shape &put(unsigned kind, P p, float w, float h, Color c, Color b = 0, Color line = Ink, float lw = 0,
             float radius = 0, float opacity = 1) {
    return shapes.emplace_back(Shape{m.map(p),
                                     m.ex * w,
                                     m.ey * h,
                                     {w, h},
                                     radius,
                                     lw,
                                     m.opacity * opacity,
                                     0,
                                     kind,
                                     c,
                                     b ? b : c,
                                     line,
                                     0,
                                     0,
                                     0,
                                     0});
  }
  void box(float x, float y, float w, float h, Color c, float r = 0, float lw = 0, Color ln = Ink,
           Color b = 0, float a = 1) {
    put(0, {x, y}, w * .5, h * .5, c, b, ln, lw, r, a);
  }
  void oval(float x, float y, float w, float h, Color c, float lw = 0, Color ln = Ink, Color b = 0,
            float a = 1) {
    put(1, {x, y}, w, h, c, b, ln, lw, 0, a);
  }
  void disc(float x, float y, float r, Color c, float lw = 0, Color ln = Ink) { oval(x, y, r, r, c, lw, ln); }
  void glow(float x, float y, float w, float h, Color c, float a = .6) {
    put(2, {x, y}, w, h, c, 0, 0, 0, 0, a);
  }
  void seg(P a, P b, float width, Color c, float alpha = 1) {
    P d = b - a;
    float length = d.len(), h = width * .5f;
    if (length < .001f) {
      disc(a.x, a.y, h, c);
      return;
    }
    P v = d * (1 / length);
    auto &s = put(0, (a + b) * .5f, length * .5 + h, h, c, 0, 0, 0, h, alpha);
    s.axisX = m.vector(v) * s.extent.x;
    s.axisY = m.vector({-v.y, v.x}) * h;
  }
  void tri(P a, P b, P c, Color color, Color bottom = 0) {
    auto &s = put(3, a, 1, 1, color, bottom);
    s.axisX = m.vector(b - a);
    s.axisY = m.vector(c - a);
  }
  void poly(std::initializer_list<P> pts, Color c, float lw = 0, Color edge = Ink) {
    auto first = pts.begin();
    for (auto p = first + 1; p + 1 < pts.end(); ++p)
      tri(*first, *p, *(p + 1), c);
    if (lw) {
      P prev = *(pts.end() - 1);
      for (P pt : pts) {
        seg(prev, pt, lw, edge);
        prev = pt;
      }
    }
  }
  void curve(P a, P b, P c, float w, Color col, int n = 8) {
    P old = a;
    for (int i = 1; i <= n; i++) {
      float u = float(i) / n, v = 1 - u;
      P p = a * (v * v) + b * (2 * u * v) + c * (u * u);
      seg(old, p, w, col);
      old = p;
    }
  }
  void arc(float x, float y, float rx, float ry, float t0, float t1, float w, Color c, int n = 24) {
    P p;
    for (int i = 0; i <= n; i++) {
      float a = t0 + (t1 - t0) * i / n;
      P q = {x + rx * std::cos(a), y + ry * std::sin(a)};
      if (i)
        seg(p, q, w, c);
      p = q;
    }
  }
  void spark(float x, float y, float r, Color c, float rot = 0) {
    push(x, y, 1, rot);
    for (int i = 0; i < 4; i++) {
      P a = polar(Pi * .5f * i, r);
      P v = {-a.y * .17f, a.x * .17f};
      tri(a, v, v * (-1), c);
    }
    pop();
  }
  void txt(string str, float x, float y, int size, Color color = White, float maxWidth = 1220,
           Color outline = Ink, float progress = 0, Color active = Gold, bool japanese = false) {
    if (str.empty())
      return;
    auto &g = font.layout(str, size, japanese);
    float z = min(1.f, maxWidth / g.advance);
    auto &s = put(4, {x, y}, g.w * z * .25f, g.h * z * .25f, color, active, outline);
    s.u = g.u;
    s.v = g.v;
    s.w = g.w;
    s.h = g.h;
    s.progress = progress;
  }
};
// A cue keeps the source frame clock, even if the output uses a different rate.
struct Cue {
  int a, b;
  string line, extra, who;
  vector<int> marks;
};
struct Scene { string setting, cast, prop, label; };
struct Painting {
  int index;
  float x, y, from, to, left, top, width, height;
};
struct DetailPart {
  float x, y, w, h;
  Color color;
  float radius;
};
struct Detail {
  float start, end, direction;
  vector<DetailPart> parts;
};
struct BookPage { int frame, mask, top, bottom, step; };
struct Film {
  string id, title;
  float length;
  int fps, width;
  float bpm = 0;
  vector<Cue> cues, backing, cards;
  string endTitle, credit, voiceCredit;
  Color tint = Gold;
  vector<std::pair<float, string>> chapters;
  vector<std::pair<float, int>> shots;
  vector<float> amplitude;
  vector<Scene> scenes;
  vector<Detail> details;
  vector<BookPage> pages;
  vector<int> panels;
  vector<Painting> camera;
  vector<string> paintings;
  bool illustration = false;
  int openingEnd = 0, albumStart = 0, albumStep = 0, castEnd = 0;
  vector<string> albumSubtitle;
  string welcome, continueText, albumTitle, writer, production, castHeading, castLine;
  bool wideTitle = false;
  vector<Painting> album;
};
