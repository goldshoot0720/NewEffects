// A layered city, lanterns and the rooftop party.
void skyline(Draw &d, float t, bool night, float shift, bool rural = false) {
  Color sky = night ? 0x191944 : 0x4285bc;
  d.box(640, 360, 1280, 720, sky, 0, 0, Ink, night ? 0xfc7974 : 0xffe4b0);
  d.glow(940, 168, 320, 314, 0xffbe74, .7);
  d.disc(940, 168, night ? 57 : 86, night ? 0xfff0c8 : 0xffedaa);
  if (night)
    for (int i = 0; i < 80; i++)
      d.disc(rnd(i) * 1280, rnd(i + 111) * 322, 1 + 2 * rnd(i + 122), White);
  for (int j = 0; j < 7; j++) {
    float x = 1600 * fract((j * 223 + t * 8) / 1590) - 130, y = 83 + 130 * rnd(j + 5);
    for (int i = -1; i <= 1; i++)
      d.oval(x + 59 * i, y + 15 * std::abs(i), 82, 27, White, 0, Ink, 0, night ? .08 : .35);
  }
  for (int i = 0; i < 10; i++) {
    float x = 1850 * fract((i * 185 - shift * .22f) / 1850) - 240;
    d.oval(x, 534, 284, 153 + rnd(i + 1) * 147, night ? 0x563967 : 0x558b8c, 0, Ink,
           night ? 0x452960 : 0x1d535e);
  }
  if (!rural)
    for (int layer = 0; layer < 2; layer++)
      for (int i = 0; i < 20; i++) {
        float x = 1660 * fract((i * 83 - shift * (.46f + .44f * layer)) / 1660) - 158;
        float y = 242 + layer * 103 + rnd(i + layer * 121) * 147;
        Color color = night ? (layer ? 0x25204b : 0x584069) : (layer ? 0x286181 : 0x638fa3);
        d.box(x, y + 146, 78, 292, color, 3);
        d.box(x, y, 78, 5, night ? Rose : 0xc4edf1);
        for (int r = 0; r < 7; r++)
          for (int j = -1; j <= 1; j++) {
            bool lit = rnd(124 * i + 57 * r + j) > .48;
            d.box(x + j * 22, y + r * 18 + 16, 15, 8,
                  night ? (lit ? Gold : 0x575381) : (lit ? 0xbbe8ea : 0x376783), 1);
          }
      }
  d.box(640, 610, 1280, 228, night ? 0x3a224b : 0x629b85, 0, 0, Ink, night ? 0x140e33 : 0x364655);
}
void lantern(Draw &d, float x, float y, float s, float a) {
  d.push(x, y, s, .055 * sin(a));
  d.seg({0, -125}, {0, 0}, 3, Ink);
  d.glow(0, 0, 155, 145, 0xff8236, .69);
  d.box(0, 0, 52, 100, Ink, 6);
  d.oval(0, 0, 37, 41, 0xff9470, 3, Ink, 0xbc2135);
  for (int i = -2; i <= 2; i++)
    d.curve({-29.f, i * 13.f}, {0, i * 13.f + 7}, {29.f, i * 13.f}, 1.8, 0xb02b29);
  d.seg({-19, -43}, {19, -43}, 6, Gold);
  d.seg({-19, 43}, {19, 43}, 6, Gold);
  for (int j = -1; j <= 1; j++)
    d.seg({3.f * j, 50}, {8.f * j, 77}, 4, Gold);
  d.pop();
}
void Show::lottery() {
  bool band = chapter == 4 || chapter == 8;
  skyline(d, t, t > 56.4, band ? t * 42 : 0);
  for (int j = 0; j < 13; j++)
    lantern(d, 40 + 100 * j, 59 + 29 * sin(.98f * j + t * .62f), .72f, t * 3 + j);
  floor(470, 0x943961, 0x271740);
  lights(39, Gold);
  auto cake = [&](float x, float y, float s) {
    d.push(x, y, s);
    d.oval(0, 42, 162, 33, 0xffefda, 5, Ink);
    d.box(0, 1, 274, 91, 0xffdfaf, 23, 5, Ink, 0xe76f66);
    d.box(0, 3, 270, 13, White, 4);
    d.oval(0, -36, 137, 29, 0xfff8ec, 4);
    for (int j = 0; j < 11; j++)
      d.disc((j - 5) * 23, -29 + 11 * cos((j - 5) * .32f), 14, White);
    for (int j = -3; j <= 3; j++) {
      float x = 33 * j;
      d.disc(x, -41, 14, 0xf43858, 2);
      d.disc(x - 3, -45, 3, White);
      if (j % 2 == 0)
        continue;
      d.box(x, -77, 15, 57, j < 0 ? Aqua : 0xff94cb, 4, 3);
      d.glow(x, -121, 72, 74, Gold, .91);
      d.oval(x + 3 * sin(12 * t + j), -119, 9, 16 + 4 * pulse, Gold);
      d.disc(x, -116, 6, White);
    }
    d.txt("生日快樂", 0, 14, 30, White, 220, 0x9d3e35);
    d.pop();
  };
  auto gift = [&](float x, float y, float s) {
    d.push(x, y, s, .07 * sin(t * 3));
    d.box(0, 8, 152, 126, Rose, 14, 4, Ink, 0xce214e);
    d.box(0, -47, 170, 36, 0xff5680, 6, 4);
    d.box(0, 3, 26, 133, Gold, 2);
    ribbon(0, -75, 1.34, Gold);
    d.pop();
  };
  auto lotteryBall = [&](int j, float x, float y, float s) {
    d.push(x, y, s, .16f * sin(j + t * 2));
    d.oval(0, 0, 37, 37, j % 2 ? Gold : Aqua, 4, Ink, j % 2 ? 0xfa7e21 : 0x248ca7);
    d.disc(0, 0, 25, White);
    d.txt(std::to_string(1 + (j * 17 + 6) % 38), 0, 0, 27, Ink, 45, White);
    d.disc(-13, -26, 5, White);
    d.pop();
  };
  if (t < 3.25) {
    player(Bubu, X, 178, 1.16, Wave, false);
    d.txt("統一發票頭獎得主鋒兄", X, 509, 51, White);
    d.txt("威力彩頭獎得主塗哥", X, 583, 65, Gold);
  } else if (t < 6) {
    float x = 186 + 885 * (t - 3.25f) / 2.75f;
    for (int s : {-1, 1}) {
      d.push(x + s * 144, 471, 1, t * 5);
      d.disc(0, 0, 74, 0x333854, 11, Ink);
      d.disc(0, 0, 58, 0x9caab6);
      for (int i = 0; i < 9; i++)
        d.seg({0, 0}, polar(i * tau / 9, 57), 4, White);
      d.disc(0, 0, 9, Ink);
      d.pop();
      d.seg({x + 144 * s, 471}, {x + 78 * s, 361}, 17, Aqua);
    }
    d.seg({x - 109, 408}, {x + 104, 408}, 15, Aqua);
    d.seg({x + 78, 361}, {x + 45, 326}, 8, Ink);
    player(Bubu, x - 48, 212, .78, Hold, false, .6);
    gift(x + 161, 304, .7);
  } else if (band) {
    float lead = chapter == 8 ? local : local + 7;
    int solo = int(lead / 3.4f) % 4;
    if (solo == 2 && t < 136) {
      player(Feng, 329, 238, 1.49, Guitar, false);
      player(Tu, 939, 235, 1.43, Jump, false, -1);
      for (int j = 0; j < 9; j++)
        lotteryBall(j, 39 + 149 * j, 519 + 15 * sin(beat + j), .77);
    } else {
      player(Feng, 254, 232, 1.04, Guitar, false);
      player(Tu, 1015, 224, 1.06, Cheer, false, -1);
      for (float s : {-1.f, 1.f}) {
        d.box(1018 + 81 * s, 418, 105, 82, Rose, 12, 4);
        d.oval(1018 + 81 * s, 380, 51, 12, White, 3);
        d.seg({1018 + s * 92, 342}, {1018 + s * 66, 360 + 28 * sin(beat + s)}, 7, Gold);
      }
      d.disc(1015, 471, 76, White, 8, Ink);
      d.spark(1015, 471, 44, Rose, t);
      player(Bubu, X, 243, 1.23f + .2f * (.5f + .5f * sin(t * 1.7f)), Jump, false, -.2f);
      if (t > 136.2)
        finale("招財喵布布", "鋒兄   ×   塗哥", 560);
    }
    lights(62, Gold, true);
  } else if (chapter == 5 || oneOf(cue, {6, 8, 16, 18})) {
    int family[] = {Uncle, Aunt, Feng, Tu, Mother, Father};
    for (int i = 0; i < 6; i++)
      player(family[i], 115 + i * 210, 213 + 14 * cos(t + i), .87, i % 2 ? Cheer : Wave, singing(),
             i < 3 ? .5 : -.5, false, i);
    d.box(X, 517, 1236, 262, 0xe66351, 27, 5, Ink, 0xac2851);
    d.box(X, 396, 1228, 21, Gold, 8);
    for (int i = 0; i < 6; i++) {
      float x = 108 + i * 212;
      d.oval(x, 454, 88, 25, White, 3);
      for (int j = 0; j < 5; j++)
        d.oval(x - 52 + j * 25, 439 + 9 * sin(j), 20, 11, j % 2 ? 0x68b765 : 0xff9c34, 2);
    }
    player(Bubu, X, 365, .63, Wave, singing());
    cake(X, 521, .7);
  } else if (oneOf(cue, {2, 3, 5, 7, 15, 17}) || (!lyric && oneOf(chapter, {2, 6}))) {
    bool invoice = chapter == 1;
    player(invoice ? Feng : Tu, 321, 221, 1.32f + .08 * v, Point, singing(), .7);
    d.push(865, 300 + 8 * sin(t * 3), .96 + .04 * pulse, -.06);
    d.box(0, 0, 528, 301, White, 19, 7, Ink, 0xffe4ac);
    d.box(0, -88, 505, 93, invoice ? 0xe74049 : 0x18796a, 10);
    d.txt(invoice ? "統一發票　頭獎" : "威力彩　頭獎", 0, -89, 42, White, 472);
    if (!invoice)
      for (int j = 0; j < 6; j++)
        lotteryBall(j, (j - 2.5) * 72, 6, .84);
    d.txt(invoice ? "20 萬元" : "分紅 2,025 萬元", 0, invoice ? 20 : 87, invoice ? 77 : 49, 0xb63337, 465,
          White);
    if (invoice)
      for (int i = 0; i < 52; i++)
        d.box((i - 26) * 7, 99, 1 + 4 * rnd(i), 38, Ink);
    d.pop();
    lights(28, Gold, true);
  } else {
    int star = t < 8.73 ? Feng : oneOf(cue, {0, 9, 19}) ? Bubu : chapter == 1 ? Feng : Tu;
    player(star == Bubu ? Feng : Bubu, 233, 247, 1.02, Wave, false, .6);
    player(star == Tu ? Feng : Tu, 1046, 245, 1.04, Jump, false, -.7);
    player(star, X, 207, 1.38, Cheer, singing());
    cake(X, 470, 1);
    gift(315, 490, .71);
    gift(965, 490, .73);
    if (star == Feng)
      sign(X, 75, "鋒兄 37 歲", 289);
  }
}
