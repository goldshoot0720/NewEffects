#pragma once
#include "Draw.hpp"
enum Role {
  Penguin,
  Feng,
  Whale,
  Yuru,
  Sun,
  Kitty,
  Dragon,
  Zhixuan,
  Bubu,
  Tu,
  Hood,
  San,
  Father,
  Mother,
  Uncle,
  Aunt
};
enum Act { Sing, Wave, Point, Guitar, Jump, Bow, Strings, Cheer, Hold, Present };
struct Cast {
  Draw &d;
  float t, beat, level;
  bool reunion = false;
  static constexpr Color skin = 0xffdfc0, salmon = 0xff9a7f;
  // A tapered two-sided lock with an ink contour.
  void lock(P a, P b, P c, float width, Color color) {
    auto v = c - a;
    P normal = {-v.y / v.len(), v.x / v.len()};
    auto strip = [&](float r, Color fill) {
      P p = a, q = a;
      for (int i = 1; i <= 9; i++) {
        float u = i / 9.f, z = 1 - u;
        P center = a * (z * z) + b * (2 * z * u) + c * (u * u), w = normal * (r * 4 * u * z);
        d.tri(p, q, center + w, fill);
        d.tri(q, center - w, center + w, fill);
        p = center + w;
        q = center - w;
      }
    };
    strip(width + 2.1, Ink);
    strip(width, color);
  }
  void ribbon(float x, float y, float s, Color color, float tilt = 0) {
    d.push(x, y, s, tilt);
    for (float a : {-1.f, 1.f}) {
      d.push(0, 0, 1, 0, 1, a);
      d.poly({{0, 1}, {14, 5}, {25, 30}, {9, 26}}, mix(color, Ink, .24), 2.4);
      d.poly({{0, 0}, {29, -15}, {34, 12}, {23, 14}}, color, 3);
      d.seg({10, 0}, {23, -4}, 2, mix(color, White, .45));
      d.pop();
    }
    d.box(0, 0, 16, 18, color, 6, 3);
    d.pop();
  }
  void ears(Color l, Color r, float y = 0) {
    for (float side : {-1.f, 1.f}) {
      d.push(0, y, 1, 0, 1, side);
      d.poly({{26, -59}, {75, -108}, {84, -85}, {81, -29}}, side < 0 ? l : r, 5);
      d.poly({{43, -60}, {71, -90}, {75, -43}}, 0xffb4a5);
      d.poly({{50, -54}, {67, -72}, {64, -56}, {78, -65}, {70, -44}}, White);
      d.pop();
    }
  }
  void head(int id, float mouth, float look, bool blink, bool mad, float wave) {
    bool cat = id == Kitty || id == Bubu,
         man = id == Feng || id == Hood || id == Tu || id == Father || id == Uncle,
         glasses = id == Feng || id == Hood || id == Uncle || id == Mother;
    bool red = id == Zhixuan, hood = id == Hood || id == San;
    const Color hues[] = {0x393044, 0x342837, 0x466ad2, 0x513044, 0xff7637, White,    0xe3d7ff, 0xd74338,
                          White,    0x27263a, 0x433145, 0x703a32, 0x938699, 0xd4b6aa, 0x665769, 0x96686c};
    Color hair = hues[id], lit = mix(hair, White, .22), dark = mix(hair, Ink, .4), face = cat ? White : skin;
    if (!man && !cat && !red && !hood && id != Penguin && !(reunion && (id == Sun || id == Dragon || id == Whale))) {
      d.box(0, 30, 176, 212, dark, 83, 5, Ink, hair);
      for (float s : {-1.f, 1.f})
        lock({s * 61, -17}, {s * (110 + 6 * wave), 74}, {s * 70, 153 + 5 * wave}, 21, hair);
    }
    if (red) {
      for (float s : {-1.f, 1.f}) {
        d.push(s * 76, -32, 1, s * (-.18 + .06 * wave));
        d.oval(9 * s, 36, 32, 62, hair, 4, Ink, 0x8f2435);
        lock({0, -16}, {52 * s, 38}, {26 * s, 94 + wave * 9}, 13, hair);
        d.curve({12 * s, -7}, {30 * s, 5}, {35 * s, 33}, 3, lit);
        d.pop();
      }
      ears(hair, hair);
    }
    if (cat)
      ears(id == Kitty ? White : 0xed8740, id == Kitty ? White : 0xf39b4a);
    if (hood) {
      ears(0x373448, 0xf98a36, -5);
      d.oval(0, 0, 100, 99, White, 5, Ink, 0xdba78b);
      d.oval(-49, -59, 31, 24, Ink);
      d.oval(35, -68, 29, 22, 0xf48a34);
    }
    if (id == Dragon) {
      for (float s : {-1.f, 1.f}) {
        d.poly({{40 * s, -54}, {66 * s, -85}, {61 * s, -125}, {85 * s, -90}, {76 * s, -48}}, 0xf2edff, 4);
        d.seg({63 * s, -92}, {81 * s, -88}, 2, 0x9376ce);
        d.poly({{62 * s, -10}, {107 * s, -23}, {69 * s, 13}}, skin, 4);
      }
    }
    if (!cat) {
      d.oval(0, -9, 85, 81, hair, 4, Ink, dark);
      for (float s : {-1.f, 1.f})
        d.oval(72 * s, 13, 14, 19, skin, 4, Ink, salmon);
    }
    d.oval(0, 6, cat ? 88 : 74, cat ? 72 : 68, face, 4, Ink, cat ? 0xffe6d1 : 0xffc199);
    d.oval(0, 2, cat ? 82 : 70, 64, face);
    if (cat) {
      d.oval(-24, -45, 28, 19, id == Kitty ? 0x494659 : 0xf29443);
      if (id == Bubu) {
        d.oval(15, -47, 23, 16, Ink);
        d.oval(42, -40, 17, 14, 0xee883c);
      }
      for (float s : {-1.f, 1.f})
        for (int j = -1; j <= 1; j++)
          d.seg({s * 57, 25.f + 6 * j}, {s * 95, 25.f + 13 * j}, 2.5, Ink);
    } else {
      d.oval(0, -51, 78, 35, lit, 0, Ink, hair);
      if (man) {
        for (int n = -3; n <= 3; n++) {
          float x = n * 21.f;
          lock({x + (id == Tu ? -3 : 23), -76}, {x - 19, -54},
               {x - (id == Tu ? -2 : 9), -25.f + 8 * std::cos(2 * n)}, 16, hair);
        }
        if (!hood) {
          lock({-45, -59}, {-18, -98}, {28, -97}, 13, hair);
          lock({-55, -54}, {-44, -87}, {-15, -99}, 9, hair);
        }
        d.curve({-49, -60}, {-31, -77}, {4, -76}, 3, lit);
      } else {
        for (float s : {-1.f, 1.f})
          lock({48 * s, -62}, {83 * s, -10}, {69 * s, 49 + 4 * wave}, 14, hair);
        for (int j = -2; j <= 2; j++) {
          float x = 25 * j;
          lock({x * .61f, -76}, {x + 5, -49}, {x * 1.19f + 8, -18.f + 8 * std::cos(2.6f * j)}, 16, hair);
          d.seg({x * .82f - 3, -52.f - std::abs(j) * 2}, {x * .82f + 6, -53.f - std::abs(j) * 2}, 4, lit);
        }
      }
    }
    if (id == Penguin) {
      d.arc(0, -8, 87, 83, Pi, 2 * Pi, 26, Ink);
      d.oval(0, -72, 72, 31, 0x4a495c, 4, Ink, 0x252739);
      for (float s : {-1.f, 1.f}) {
        d.disc(s * 31, -76, 9, White);
        d.disc(s * 29, -76, 5, Ink);
      }
      d.poly({{-23, -58}, {0, -74}, {23, -58}, {0, -51}}, 0xffb526, 3);
      d.seg({-71, -30}, {-54, -13}, 4, White);
      d.seg({-54, -30}, {-71, -13}, 4, White);
    }
    if (red)
      for (float s : {-1.f, 1.f})
        ribbon(78 * s, -47, .57, 0x363043, s * .4);
    if (id == Whale) {
      for (int i = -4; i <= 4; i++)
        d.disc(77 * std::sin(i * .28f), -83 * std::cos(i * .28f), 14, White, 2, 0x879bd6);
      ribbon(74, -36, .61, Aqua, .4);
    }
    if (id == Whale || id == Dragon) {
      d.curve({-5, -86}, {-36, -141}, {17, -133}, 4, hair);
      d.curve({17, -133}, {33, -123}, {18, -106}, 4, hair);
    }
    if (reunion && id == Sun) {
      ribbon(81, -36, .95f, 0x39233a, .45f);
      for (float x : {81.f, 88.f}) {
        d.seg({x, -37}, {x + wave * 3, 21}, 2, Gold);
        d.disc(x + wave * 3, 22, 4, Gold, 1);
      }
    }
    if (id == Sun || id == Dragon) {
      for (int j = 0; j < 10; j++)
        d.disc(66 + std::cos(j * tau / 10) * 14, -46 + std::sin(j * tau / 10) * 14, 8,
               id == Sun ? Gold : White, 1.5);
      d.disc(66, -46, 10, id == Sun ? 0xcf4928 : 0x805bc2, 2);
    }
    d.push(look * 6, 0);
    for (float s : {-1.f, 1.f}) {
      float x = s * (cat ? 35.f : 31.f), y = 7;
      d.oval(x * 1.43, 27, 12, 5, 0xff9e91, 0, Ink, 0, .8);
      if (!cat)
        d.seg({x - 10, -15.f + 4 * s * (mad ? -1 : 1)}, {x + 11, -16.f - 4 * s * (mad ? -1 : 1)},
              man ? 4.4 : 3, Ink);
      if (blink)
        d.curve({x - 11, y + 4}, {x, y - 9}, {x + 11, y + 4}, 4, Ink);
      else {
        float w = man ? 10 : 14, h = man ? 12 : 17;
        d.oval(x, y, w + 2, h, 0xfffef9, 1.7);
        d.oval(x + look * 3, y, w - 1, h - 1, Ink, 2.8, Ink,
               cat                                         ? 0x8ec256
               : id == Whale || id == Yuru || id == Dragon ? 0x507eda
               : red || id == Sun                          ? 0xff7e1e
                                                           : 0x824c51);
        d.oval(x + look * 3, y - 2, w * .48, h * .61, Ink);
        d.disc(x - 3 + look * 3, y - 5, man ? 3.4 : 4.6, 0xffffff);
        d.disc(x + 4 + look * 3, y + 6, 1.9, White);
        if (!man)
          d.curve({x - s * 12, y - 7}, {x, y - 16}, {x + s * 18, y - 12}, 3.5, Ink);
      }
      if (glasses) {
        d.arc(x, y, 26, 20, 0, tau, 4.6, 0x242033);
        d.seg({x - 18, -1}, {x - 12, -7}, 2.3, White);
        d.seg({x + s * 25, 1}, {s * 70, -4}, 4, Ink);
      }
    }
    if (glasses) {
      d.seg({-5, 5}, {5, 5}, 4, Ink);
      d.curve({-11, 34}, {0, 29}, {11, 34}, 3, 0x653b32);
      d.seg({-6, 59}, {6, 59}, 3, 0x66412d);
    }
    if (cat)
      d.poly({{-7, 23}, {7, 23}, {0, 29}}, 0xf77d85, 2);
    if (mouth > .1f) {
      float h = 4 + mouth * 8;
      d.oval(0, 43, 12 + 3 * mouth, h, 0x651b38, 2.4);
      d.oval(0, 43 + h * .39, 8, h * .38, 0xff7673);
      d.seg({-6, 43 - h * .52f}, {6, 43 - h * .52f}, 3, White);
    } else if (cat) {
      for (float s : {-1.f, 1.f})
        d.curve({0, 30}, {4 * s, 43}, {13 * s, 36}, 2.7, Ink);
    } else
      d.curve({-10, 41}, {0, mad ? 34.f : 51.f}, {10, 41}, 2.8, Ink);
    d.pop();
  }
  void guitar() {
    d.push(0, 161, .93, -.26);
    d.oval(-46, 0, 55, 51, 0xffcc6e, 5, Ink, 0xb7471e);
    d.oval(7, 0, 42, 40, 0xffcf72, 4, Ink, 0xcc5222);
    d.oval(-33, 0, 46, 42, 0xffbc51, 0, Ink, 0xd96931);
    d.box(89, 0, 148, 23, 0x804133, 5, 4);
    d.box(165, 0, 42, 33, 0xd4742c, 7, 4);
    for (int i = 0; i < 9; i++)
      d.seg({34.f + i * 13, -9}, {34.f + i * 13, 9}, 1.8, Gold);
    for (int j = 0; j < 3; j++)
      for (int s : {-1, 1})
        d.disc(152 + j * 12, s * 17, 4, White, 1.6);
    d.disc(-14, 0, 21, Ink, 4, Gold);
    d.box(-65, 0, 9, 30, Ink, 2);
    for (int i = -2; i <= 2; i++)
      d.seg({-64, 3.f * i}, {164, 3.f * i}, 1, White);
    d.pop();
  }
  struct Reach { P hand; float pull; };
  void player(int id, float x, float y, float z, Act act = Sing, bool talking = true, float look = 0,
              bool mad = false, float phase = 0, const Reach *reach = nullptr) {
    bool girl = id == Zhixuan || id == Sun || id == Dragon || id == Whale || id == Yuru || id == San ||
                id == Aunt || id == Mother;
    bool cat = id == Kitty || id == Bubu;
    constexpr Color coats[] = {0x383646, 0xe8b980, 0x2847a6, 0x9dd7ff, 0xfff2ca, 0xfff4e8,
                               0xeee1ff, 0x30273b, 0x36313f, 0x9393a5, 0xfff3dd, 0xffcb62,
                               0x3d6c9f, 0xff6c75, 0x427576, 0xb25491};
    Color coat = coats[id], accent = id == Zhixuan  ? 0xff393f
                                     : id == Whale  ? 0x54baf9
                                     : id == Yuru   ? 0x25395f
                                     : id == Dragon ? 0x9360ef
                                                    : Gold;
    if (reunion && id == Sun) coat = 0x382837;
    Color trousers = girl || cat || id == Penguin ? 0x302a43 : 0x335580, hand = cat ? White : skin;
    float wave = std::sin(beat * .5f + phase + id * .54f), sway = std::cos(beat * .5f + phase + id * .54f),
          pulse = std::cos(beat + phase);
    float jump = act == Jump ? std::pow(max(0.f, pulse), 2) * 40 : 0, bow = act == Bow ? .9f + .1f * wave : 0;
    float sign = look < 0 ? -1 : 1;
    const float dip = reach ? 42 - 12 * reach->pull : 0;
    const float lean = reach ? .62f - .21f * reach->pull : 0;
    d.oval(x, y + z * 270, 98 * z, 13 * z, 0x110922, 0, Ink, 0, .37);
    d.push(x, y - jump, z);
    if (id == Whale || id == Dragon) {
      bool whale = id == Whale;
      Color col = whale ? 0x3865ca : 0xd9c5ff;
      for (int pass = 0; pass < 2; pass++)
        for (int j = 0; j <= 34; j++) {
          float u = j / 34.f, a = 1.3f - u * 2.1f;
          float bx = 34 + 95 * cos(a), by = 145 + 68 * sin(a) + wave * 13 * u;
          d.disc(bx, by, whale ? 24 - 12 * u - 4 * pass : 27 - 21 * u - 3 * pass, pass ? col : Ink);
          if (pass && !whale && j % 3 == 0)
            d.seg({bx - 5, by + 1}, {bx + 5, by - 2}, 2, White);
        }
      if (whale) {
        d.push(102, 96 + wave * 13, 1, -.67f);
        for (float s : {-1.f, 1.f})
          lock({0, 4}, {s * 32, -6}, {s * 36, -39}, 12, col);
        d.pop();
      } else
        for (float s : {-1.f, 1.f}) {
          d.poly(
              {{s * 49, 133}, {s * 92, 125}, {s * 130, 150}, {s * 142, 185}, {s * 108, 165}, {s * 88, 182}},
              col, 3);
        }
    }
    if (reunion && (id == Sun || id == Dragon || id == Whale))
      d.box(0, 67, 174, 221, id == Sun ? 0xdb5822 : id == Dragon ? 0xc2adf2 : 0x486cbf, 78, 4);
    if (id == Whale || id == Dragon || id == Sun)
      for (float s : {-1.f, 1.f})
        for (int i = 0; i < 3; i++)
          lock({s * 58, 0}, {s * (85 + 17 * i), 73}, {s * (61 + 11 * i) + wave * 7, 145 + 10 * i}, 17,
               id == Sun     ? 0xe65a26
               : id == Whale ? 0x649dfd
                             : 0xc2adf2);
    if (id == Kitty)
      d.box(0, 122, 152, 122, 0x363341, 22, 4);
    if (cat) {
      for (int i = 0; i < 18; i++) {
        float u = i / 17.f;
        d.disc(-40 - 85 * u, 167 + 48 * std::sin(u * Pi) - 54 * u + wave * u * 16, 14, Ink);
      }
      for (int i = 0; i < 18; i++) {
        float u = i / 17.f;
        d.disc(-40 - 85 * u, 167 + 48 * std::sin(u * Pi) - 54 * u + wave * u * 16, 11,
               i % 8 < 4 ? White : (id == Bubu ? 0xfa903d : 0x51475b));
      }
    }
    for (float s : {-1.f, 1.f}) {
      float step = (act == Jump ? 13 : 5) * wave * s;
      P knee = {s * 32 + step, 210.f + 3 * pulse}, foot = {s * 39, 251.f + min(0.f, step) * .6f};
      P hip = {s * 24 + wave * 5, 159};
      if (reach) {
        hip = {s * 24, 159 + dip};
        knee = {hip.x + 53 - 9 * reach->pull, hip.y + s * 13};
        foot = {s * 42, 251};
      }
      for (int pass = 0; pass < 2; pass++) {
        float w = (girl ? 24 : 33) - 7 * pass;
        d.seg(hip, knee, w, pass ? (girl ? skin : trousers) : Ink);
        d.seg(knee, foot, w, pass ? trousers : Ink);
      }
      if (id == Penguin)
        for (int j = 0; j < 2; j++)
          d.seg({knee.x - 11, knee.y + 5 + j * 6}, {knee.x + 11, knee.y + 5 + j * 6}, 3, White);
      d.box(foot.x + 4 * s, foot.y + 8, girl ? 38 : 52, 26, girl ? 0x562c38 : White, 11, 4, Ink,
            girl ? 0x271e39 : 0xc8c4d4);
      d.seg({foot.x - 10, foot.y + 14}, {foot.x + 10, foot.y + 14}, 3, id == Penguin ? Gold : Ink);
    }
    if (reach)
      d.push(159 * std::sin(lean), dip + 159 * (1 - std::cos(lean)), 1, lean);
    else
      d.push(wave * 6, 4 * pulse + bow * 15, 1, .036f * wave + .08f * sign * bow);
    d.box(0, 116, 118, 129, coat, 27, 4.5, Ink, mix(coat, Ink, .2));
    if (girl) {
      d.poly({{-48, 129}, {48, 129}, {79, 191}, {32, 200}, {-32, 200}, {-79, 191}}, coat, 4);
      d.curve({-75, 183}, {0, 201}, {75, 183}, 5, accent);
      for (int j = -2; j <= 2; j++)
        d.seg({j * 16.f, 143}, {j * 23.f, 185}, 2, mix(coat, Ink, .4));
      d.box(0, 136, 111, 14, Ink, 3);
      d.box(0, 136, 23, 16, Gold, 3);
      d.box(0, 136, 15, 9, Ink);
      d.poly({{-42, 69}, {0, 105}, {42, 69}}, White);
      if (reunion && id == Sun) {
        for (int i = -4; i <= 4; ++i)
          d.disc(11 * i, 96 - 6 * abs(i), 9, 0xffedd7, 1);
        ribbon(0, 89, .72, Ink);
        d.disc(0, 89, 8, Gold, 2);
      } else ribbon(0, 81, .76, accent);
      d.disc(0, 110, 4, Gold);
      d.disc(0, 124, 4, Gold);
    } else if (id == Feng) {
      d.box(0, 120, 50, 101, Ink, 4);
      for (float s : {-1.f, 1.f}) {
        d.poly({{s * 24, 63}, {s * 51, 73}, {s * 26, 102}}, 0x293650, 2);
        d.seg({s * 43, 130}, {s * 33, 147}, 3, 0x946449);
        d.disc(s * 36, 81, 3, Gold);
      }
    } else if (id == Tu) {
      d.box(0, 115, 95, 30, White, 4);
    } else {
      d.box(0, 119, 68, 101, White, 29, 2);
      for (float s : {-1.f, 1.f})
        d.seg({s * 16, 76}, {s * 14, 103}, 3, Ink);
      if (cat) {
        d.disc(0, 120, 14, Gold, 2);
        d.seg({-8, 120}, {8, 120}, 2, Ink);
        d.disc(0, 124, 3, Ink);
      } else
        d.seg({0, 81}, {0, 170}, 2, 0x968482);
    }
    if (id == Whale) {
      d.oval(0, 166, 39, 29, White, 2, 0xbfc4de);
      for (int j = -3; j <= 3; j++)
        d.disc(j * 10, 185 - j * j, 6, White, 1, 0xc9c5ec);
      d.oval(13, 169, 10, 6, 0x315eb9);
    }
    if (id == Kitty)
      for (float s : {-1.f, 1.f})
        d.seg({s * 42, 72}, {s * 51, 151}, 10, 0x282832);
    if (id == Bubu || id == Kitty)
      for (int j = -1; j <= 1; j++)
        d.disc(21 + 5 * j, 98 + 2 * std::abs(j), 2, Ink);
    if (id == Tu)
      d.box(1, 114, 82, 22, White, 2);
    if (id == Tu)
      d.txt("TU", 0, 114, 20, Ink, 72, White);
    if (act == Guitar) {
      d.seg({48, 74}, {-59, 162}, 13, 0x663023);
      guitar();
    }
    float mouth = talking ? sat(.24f + .55f * level + .24f * std::sin(t * 31) + .12f * std::cos(43 * t)) : 0;
    bool blink = fract(t * .37f + id * .189f + phase) < .036f || act == Bow;
    d.push(3 * wave, 2 * sway + bow * 35, 1, .065 * wave + look * .06f + bow * sign * .25f - .54f * lean);
    head(id, mouth, look, blink, mad, wave);
    d.pop();
    for (float s : {-1.f, 1.f}) {
      bool mic = s == sign && (act == Sing || act == Point || act == Jump || act == Bow);
      P shoulder = {s * 47, 95}, wrist = {s * 76, 165};
      if (mic)
        wrist = {s * (talking ? 28.f : 51.f), talking ? 89.f + 3 * sway : 136.f + wave * 4};
      else if (act == Wave || act == Jump || act == Cheer)
        wrist = {s * (113 + 10 * wave), 24 + 23 * sway};
      else if (act == Point || act == Present || act == Strings)
        wrist = {s * 151, 83 + wave * 26 * s};
      else if (act == Hold)
        wrist = {s * 49, 131 + wave * 5};
      else if (act == Sing)
        wrist = {s * (118 + 11 * sway), 95 + wave * 40};
      if (act == Guitar)
        wrist = s > 0 ? P{100 + wave * 8, 130} : P{-42, 166 + 19 * std::sin(beat)};
      if (reach) {
        // Convert the book edge to torso space so the hand stays on the cover.
        float dx = s > 0 ? (reach->hand.x - x) / z : 35;
        float dy = s > 0 ? (reach->hand.y - y) / z - 159 - dip : 0;
        wrist = {dx * std::cos(lean) + dy * std::sin(lean), 159 + dy * std::cos(lean) - dx * std::sin(lean)};
      }
      P mid = (shoulder + wrist) * .5f;
      float bend = std::sqrt(max(0.f, 55 * 55 - (wrist - shoulder).len() * (wrist - shoulder).len() * .25f));
      P elbow = mid + P{.5f * s, .83f} * bend;
      if (reach && s < 0) elbow = {-65, 135};
      for (int pass = 0; pass < 2; pass++) {
        d.seg(shoulder, elbow, 36 - 8 * pass, pass ? coat : Ink);
        d.seg(elbow, wrist, (girl || id == Tu ? 25 : 32) - 7 * pass,
              pass ? (girl || id == Tu ? hand : coat) : Ink);
      }
      d.seg(shoulder + P{0, -8}, elbow + P{0, -8}, 3, mix(coat, White, .35));
      if ((id == Feng && s == 1) || (id == Zhixuan && s == -1)) {
        P a = wrist + (elbow - wrist) * .32f;
        d.push(a.x, a.y, 1, std::atan2(wrist.y - elbow.y, wrist.x - elbow.x));
        d.box(0, 0, id == Feng ? 13 : 6, id == Feng ? 33 : 23, id == Feng ? Ink : Gold, 3);
        if (id == Feng)
          d.box(0, 0, 17, 17, 0x505873, 4, 3);
        d.pop();
      }
      if (mic && !reunion) {
        d.push(wrist.x, wrist.y, 1, -s * .39f);
        d.box(0, 1, 15, 68, 0x59607a, 7, 3, Ink, 0x252538);
        d.oval(0, -32, 15, 19, 0xf7f0df, 3, Ink, 0x6b6882);
        for (int i = -1; i <= 1; i++)
          d.seg({-10, -34.f + 5 * i}, {10, -34.f + 5 * i}, 1.9, 0x47445d);
        d.seg({-6, -13}, {6, -13}, 4, accent);
        d.pop();
      }
      if (act == Point && !mic)
        d.seg(wrist, {wrist.x + s * 17, wrist.y - 20}, 11, hand);
      d.oval(wrist.x, wrist.y, 16, 15, hand, 3.5);
      if (cat)
        d.disc(wrist.x, wrist.y, 6, 0xff9696);
      else
        d.seg({wrist.x - s * 11, wrist.y - 4}, {wrist.x - s * 3, wrist.y - 7}, 5, 0xf5ae8d);
      if (act == Strings)
        d.seg(wrist, {wrist.x, -550}, 1.3, Gold);
    }
    d.pop();
    d.pop();
  }
};
