void Show::exam() {
  const Color paint[] = {0xe92937, 0x2954b9, 0x149776, 0xe49334, 0x9348aa};
  const string team[] = {"資訊處理", "財稅行政", "衛生技術"};
  const int squad[] = {Feng, Bubu, San};
  bool sprint = chapter == 9 || chapter == 10;
  float distance = t * (sprint ? 871 : 463);
  bool still = oneOf(chapter, {2, 4, 6, 8, 11, 12});
  if (still)
    distance = 33 * local;
  bool sunset = chapter >= 10;
  d.box(X, 360, W, 720, sunset ? 0x80407a : 0x237ab0, 0, 0, Ink, 0xffd990);
  d.glow(1020, 146, 378, 358, Gold, .9);
  d.disc(1020, 146, 84, 0xffefaa);
  for (int i = 0; i < 13; i++) {
    float x = 1850 * fract(i / 13.f - distance * .09f / 1850) - 277, y = 294 - rnd(i + 365) * 134;
    d.poly({{x - 173, 382}, {x - 56, y + 12}, {x + 29, y}, {x + 210, 382}}, sunset ? 0xb45552 : 0xc67e57);
    d.tri({x + 29, y}, {x + 210, 382}, {x + 66, 382}, sunset ? 0x994059 : 0xab5b46);
    d.seg({x - 55, y + 11}, {x + 29, y}, 6, 0xffb97c);
  }
  for (int j = 0; j < 10; j++) {
    float x = 1820 * fract(j * .1f - distance * .26f / 1820) - 207;
    d.oval(x, 418, 273, 101 + 73 * rnd(j + 3), 0xffbb5b, 0, Ink, 0xdc7043);
  }
  d.box(X, 543, W, 354, 0xe89342, 0, 0, Ink, 0x9a4534);
  for (int i = 0; i < 7; i++) {
    float x = 1600 * fract(i / 7.f - distance * .5 / 1600) - 115;
    d.push(x, 367, .56f + rnd(i) * .46f);
    d.seg({0, -16}, {0, -107}, 16, 0x326052);
    for (int s : {-1, 1}) {
      d.seg({0, -55 + s * 7}, {s * 27, -55 + s * 7}, 13, 0x326052);
      d.seg({s * 27, -55 + s * 7}, {s * 27, -82 + s * 7}, 13, 0x326052);
    }
    d.pop();
  }
  for (int i = 0; i < 75; i++) {
    float y = 387 + 334 * rnd(i + 332), x = 1620 * fract(rnd(i + 111) - distance * (y / 486) / 1620) - 182;
    d.seg({x, y}, {x + rnd(i + 86) * 127 + 26, y}, 1.4 + 4 * rnd(i), Gold, .4);
  }
  auto arch = [&](float x, string s) {
    for (float side : {-1.f, 1.f}) {
      d.box(x + side * 449, 276, 58, 361, Ink, 3);
      for (int i = 0; i < 11; i++)
        d.box(x + side * 449, 125 + i * 31, 48, 24, i % 2 ? 0xe04433 : White);
    }
    d.box(x, 110, 986, 109, 0x25213e, 13, 7, Gold);
    for (int j = 0; j < 4; j++)
      for (int i = 0; i < 4; i++)
        for (int side : {-1, 1})
          if ((i + j) % 2)
            d.box(x + side * (360 + i * 30), 74 + j * 24, 28, 23, White);
    d.txt(s, x, 109, 54, Gold, 677);
  };
  auto car = [&](int id, float x, float y, float z, float wing = 0, float lift = 0, float theta = 0) {
    Color coat = paint[id];
    float shake = still ? 0 : 3.4f * sin(22 * t + x * .019f), speed = still ? 0 : t * 14;
    d.oval(x, y, 193 * z, 20 * z, 0x542029, 0, Ink, 0, .49f - lift * .001f);
    if (!still)
      for (int j = 0; j < 18; j++) {
        float a = fract(t * 1.67f + j / 18.f);
        d.oval(x - z * (139 + 232 * a), y - 27 - a * (34 + rnd(j) * 76), z * (21 + a * 40), z * (16 + a * 36),
               0xffdb91, 0, Ink, 0, (1 - a) * .64f * (1 - sat(lift / 120)));
      }
    d.push(x, y - lift, z, theta);
    d.push(0, shake);
    if (wing > 0) {
      for (float side : {-1.f, 1.f}) {
        d.push(-55, -89, wing * .78f, side * .24f + .07f * sin(5 * t));
        for (int i = 0; i < 5; i++) {
          float l = 270 - i * 30;
          d.poly({{0, -29 + i * 16}, {-l, -134 + i * 42}, {-l + 26, -81 + i * 38}, {-40, 23 + 12 * i}}, White,
                 4);
          d.seg({-l + 39, -103 + i * 41}, {-48, -21 + i * 20}, 8, i ? Aqua : Gold);
        }
        d.pop();
      }
    }
    d.box(-161, -98, 18, 65, Ink, 4);
    d.box(-156, -137, 71, 15, coat, 4, 4);
    d.poly(
        {{-181, -95}, {-103, -151}, {47, -145}, {110, -95}, {172, -85}, {194, -53}, {173, -28}, {-174, -28}},
        coat, 6);
    d.poly({{-118, -95}, {-90, -136}, {39, -132}, {83, -95}}, 0x29516c, 5);
    d.seg({1, -134}, {8, -96}, 7, Ink);
    d.seg({44, -124}, {65, -104}, 3, Aqua);
    if (id == 0 && z > .5) {
      d.push(-42, -128, .31);
      head(Feng, 0, .8, false, true, 0);
      d.pop();
    }
    d.box(-12, -154, 106, 12, Ink, 4);
    for (int i = -2; i <= 2; i++)
      d.disc(-11 + i * 22, -165, 10, White, 3);
    d.poly({{-177, -84}, {159, -83}, {106, -54}, {-174, -51}}, White);
    d.box(166, -72, 38, 14, Gold, 5, 3);
    d.box(168, -45, 59, 14, 0x464958, 5, 4);
    d.disc(2, -69, 34, White, 4);
    if (z > .4)
      d.txt(id == 0 ? "01" : id == 1 ? "08" : "16", 2, -70, 35, Ink, 57, White);
    d.seg({-60, -35}, {58, -35}, 8, Ink);
    d.pop();
    for (float s : {-1.f, 1.f}) {
      d.push(118 * s, -46, 1, speed);
      d.disc(0, 0, 49, 0x3a3440, 7);
      d.disc(0, 0, 33, Ink, 5, White);
      d.disc(0, 0, 13, Gold, 4);
      for (int j = 0; j < 8; j++) {
        float a = j * tau / 8;
        d.seg(polar(a, 15), polar(a, 27), 5, 0x9fb3c9);
        d.seg(polar(a - .07f, 46), polar(a + .07f, 46), 7, Ink);
      }
      d.pop();
    }
    d.pop();
  };
  if (!chapter) {
    arch(640 - 1340 * smooth((t - 2.8f) * .39f), "高考三級越野拉力賽");
    for (int i = 0; i < 12; i++)
      car(3 + i % 2, 1660 * fract(i / 12.f - t * .09f) - 162, 348 + (i % 3) * 26, .32);
    car(1, 958, 402, .82);
    car(2, 263, 463, .89);
    car(0, 565 + 54 * sin(t * 1.19f), 534, 1.09);
  } else if (chapter == 1) {
    int i = t < 15.1 ? 0 : t < 19.94 ? 1 : 2;
    sign(X, 104, team[i] + "車隊", 476, Gold, 42);
    car(i, X + 54 * sin(local * 1.5f), 542, 1.66 + .16f * sin(t * 1.36f));
  } else if (chapter == 2 || chapter == 11 || chapter == 12) {
    if (chapter == 12) {
      player(Feng, 770, 222, 1.25, Wave, false);
      player(Bubu, 1061, 282, 1.02, Cheer, false);
      d.txt("高考三級資訊處理", 307, 184, 48, White, 535);
      d.txt("榜首", 310, 293, 105, Gold);
      d.txt("鋒兄小劇場", 310, 397, 58);
      lights(64, Gold, true);
    } else if (chapter == 11 && t >= 151.31) {
      int i = t > 156.33 ? 2 : 1;
      sign(X, 83, (i == 1 ? "亞軍　" : "季軍　") + team[i] + "車隊", 514, Gold, 44);
      car(i, 676, 525, 1.58);
      lights(49, Gold, true);
    } else if (chapter == 11 || t < 30.48) {
      player(Bubu, 244, 248, 1.04, Cheer, false, .5);
      player(San, 1046, 250, 1.06, Wave, false, -.5);
      player(Feng, X, 185, 1.16, chapter == 11 ? Present : Cheer, false);
      if (chapter == 11) {
        d.push(X - 177, 271 - 28 * sin(beat * .5f + float(Feng) * .54f));
        for (int m : {-1, 1})
          d.arc(m * 41, -61, 29, 29, 0, tau, 10, Gold);
        d.box(0, -23, 19, 72, Gold, 5, 3);
        d.box(0, 16, 87, 20, 0x864431, 4, 4);
        d.poly({{-53, -96}, {54, -96}, {30, -38}, {0, -22}, {-30, -38}}, Gold, 5);
        d.spark(0, -60, 20, White, t);
        d.pop();
        d.push(X + 177, 274 + 28 * sin(beat * .5f + float(Feng) * .54f));
        d.box(0, 0, 140, 164, White, 5, 5);
        d.box(0, 0, 125, 148, White, 3, 2, 0xe89453);
        d.txt("榜首獎狀", 0, -43, 25, Ink, 109, White);
        for (int j = 0; j < 5; j++)
          d.box(0, -9 + j * 10, 89, 2, 0xbb8978);
        d.box(39, 51, 21, 21, 0xd93333);
        d.pop();
        lights(60, Gold, true);
      } else
        sign(640, 65, "資訊處理車隊", 410);
      car(0, 640, 546, 1.02);
    } else {
      int i = t < 35.8 ? 0 : t < 40.55 ? 1 : 2;
      string title[] = {"隊長　鋒兄", "副隊長　喵布布", "隊員　林三花"};
      car(0, 920, 496, 1.27);
      player(squad[i], 329, 202, 1.35, Wave, false, .65);
      sign(865, 187, title[i], 458, White, 39);
    }
  } else if (oneOf(chapter, {4, 6, 8})) {
    bool store = chapter == 6, shirts = chapter == 8;
    d.box(640, 360, 1280, 720,
          store    ? 0x205b72
          : shirts ? 0x302256
                   : 0x804844,
          0, 0, Ink,
          store    ? 0x41bca7
          : shirts ? 0x98567a
                   : 0xf5a952);
    lights(65);
    sign(640, 87,
         shirts  ? "資訊處理車隊限量潮 T"
         : store ? "喵布布貓咪商店"
                 : "林三花吉他教室",
         621, Gold, 43);
    if (shirts) {
      string tag[] = {"隊長", "副隊長", "隊員"};
      for (int j = 0; j < 3; j++) {
        d.push(252 + 388 * j, 309 + 14 * sin(t + j), 1, .048 * sin(t * 3 + j));
        Color c = j == 0 ? 0xe02d3d : j == 1 ? 0x218e9a : 0x5644a8;
        d.box(0, 29, 213, 268, c, 15, 5);
        for (float s : {-1.f, 1.f})
          d.poly({{s * 99, -102}, {s * 176, -56}, {s * 143, 31}, {s * 99, 3}}, c, 4);
        d.oval(0, -100, 52, 21, Ink, 5, White);
        if (local < 4) {
          d.push(0, 14, .76);
          head(squad[j], 0, 0, false, false, sin(beat));
          d.pop();
        } else
          d.txt(tag[j], 0, 28, 45);
        d.pop();
      }
    } else {
      player(store ? Bubu : San, 389, 265, 1.11, store ? Wave : Guitar, false);
      if (store) {
        for (int j = 0; j < 3; j++) {
          float x = 783 + 122 * j, y = 346 - 77 * (j % 2);
          d.box(x, y + 81, 30, 177, 0xcb8963, 8, 5);
          d.box(x, y, 189, 32, 0xffe4c2, 10, 4);
          d.box(x, y - 48, 87, 67, 0xff785e, 11, 4);
          d.oval(x, y - 76, 44, 12, White, 3);
          d.spark(x, y - 42, 17, Gold);
        }
      } else {
        for (int i = 0; i < 5; i++)
          d.seg({720, 246 + 26 * i}, {1133, 246 + 26 * i}, 3, White);
        for (int j = 0; j < 7; j++) {
          float x = 739 + 59 * j, y = 298 + 47 * sin(t * 3 + j);
          d.oval(x, y, 16, 12, Ink);
          d.seg({x + 14, y}, {x + 14, y - 69}, 6, Ink);
        }
      }
    }
  } else {
    int rank = chapter == 3 ? 7 : chapter == 5 ? 5 : chapter == 7 ? 3 : t < 109.5 ? 3 : t < 138 ? 2 : 1;
    float over = smooth((t - 106) / 5.6f), pass = smooth((t - 133.75f) / 5.6f),
          wings = smooth((t - 122.2f) / 2.8f);
    float fly = smooth((t - 124.4f) / 3.6f) * (1 - smooth((t - 137.7f) / 3.8f));
    if (t > 136.5)
      arch(1510 - 211 * (t - 137.9f), "終點　FINISH");
    for (int j = 0; j < max(0, rank - 3); j++)
      car(3 + j % 2, 376 + 111 * j + 22 * sin(t + j), 379 + 42 * (j % 2), .51);
    car(chapter == 5 ? 1 : 2, 705 - 409 * over + 31 * sin(t), 417, .77);
    car(chapter == 5 ? 2 : 1, 1034 - 176 * over - 311 * pass + 33 * cos(t * 1.45f), 484, .88);
    float x = 211 + 83 * smooth(local * .14f) + 237 * over + 383 * pass + 24 * cos(t * 1.6f);
    float tilt = -.17f * sin(Pi * sat((t - 124) / 4.7f)) + .038f * fly * sin(t * 2);
    car(0, x, 541, 1.09 + .05 * sin(t), wings, fly * (201 + 8 * sin(t * 2.1f)), tilt);
    if (t > 141.2)
      lights(85, Gold, true);
    else
      sign(264, 74, "資訊處理　No. " + std::to_string(rank), 439, Gold, 36);
  }
}
