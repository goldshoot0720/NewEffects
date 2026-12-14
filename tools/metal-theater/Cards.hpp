void Show::penguin() {
  marquee(3);
  const string labels[] = {"財富", "地位", "權力", "家教", "智力", "體魄", "外貌",
                           "福",   "禍",   "奮鬥", "健康", "精力", "性格"};
  auto card = [&](int n, float x, float y, float z, float a, float flip) {
    float w = max(.055f, std::abs(cos(Pi * sat(flip))));
    bool back = flip < .5f;
    Color c = n == 9 ? 0xc9333a : n % 2 ? 0x17406b : 0x963957;
    d.push(x, y, z, a, 1, w);
    d.box(4, 7, 136, 190, Ink, 12);
    d.box(0, 0, 136, 190, White, 12, 4, Ink, 0xf2d8ac);
    d.box(0, 0, 120, 174, back ? 0x1f2347 : c, 9, 2, Gold);
    for (float s : {-1.f, 1.f})
      for (float u : {-1.f, 1.f})
        d.spark(45 * s, 69 * u, 8, Gold);
    if (back) {
      for (int i = 0; i < 8; i++) {
        d.push(0, 0, .83, .39 * i);
        d.arc(0, 0, 60, 21, 0, tau, 1.5, Gold, 20);
        d.pop();
      }
      d.disc(0, 0, 19, Gold);
      d.spark(0, 0, 16, Ink);
    } else {
      d.arc(0, -28, 28, 28, 0, tau, 2, Gold);
      d.spark(0, -28, 22, Gold, .2 * sin(t));
      d.txt(labels[n], 0, 33, 34, White, 97);
    }
    d.pop();
  };
  auto desk = [&]() {
    d.box(X, 553, W + 24, 245, 0x402a31, 30, 5, Gold, 0x191122);
    d.oval(X, 453, 533, 102, 0x126562, 14, 0xc98c43, 0x0f393d);
    d.arc(X, 451, 486, 77, 0, tau, 3, Gold, 70);
  };
  auto hand = [&](int begin, int count, float delay) {
    player(Penguin, X, 173, 1.04, Present, singing());
    desk();
    for (int j = 0; j < count; j++) {
      float sign = j - (count - 1) * .5f;
      float u = smooth((t - delay - .13f * j) / .61f);
      float x = X + sign * 167 * u;
      card(begin + j, x, 455 + 12 * std::abs(sign) - 35 * sin(Pi * u), 1.01f, sign * .115f * u, u);
    }
  };
  if (t < 2.17f || t >= 67.95f) {
    player(Penguin, X + 17 * sin(beat * .5), 226 + 15 * sin(beat * .5), 1.08, Strings, singing());
    d.push(X, 63, 1, .074 * sin(beat * .5));
    d.box(0, 0, 428, 22, Gold, 6, 4);
    d.box(0, -20, 30, 130, 0x94491e, 7, 4);
    d.pop();
    sign(X, 520, "愛拼不會贏", 338, Gold, 39);
  } else if (t < 4.0)
    hand(0, 4, 2.17);
  else if (t < 7.3) {
    d.glow(X, 219, 466, 389, Gold, .78);
    for (float s : {-1.f, 1.f}) {
      d.box(X + s * 321, 288, 77, 487, 0xffedca, 8, 4, Ink, 0xe8a366);
      for (int i = -1; i <= 1; i++)
        d.seg({X + s * 321 + 17 * i, 103}, {X + s * 321 + 17 * i, 466}, 6, 0xcd8e58);
      for (int i = 0; i < 3; i++)
        d.box(X + s * 321, 62 + i * 19, 161 - i * 19, 20, White, 4, 3);
    }
    d.box(X, 292, 326, 461, 0xa2213f, 96, 13, Gold, 0x4d1027);
    player(Penguin, X, 236, 1.14, Sing, singing());
    d.poly({{X - 63, 112}, {X - 77, 47}, {X - 32, 79}, {X, 28}, {X + 33, 79}, {X + 77, 47}, {X + 59, 112}},
           Gold, 4);
    d.disc(X, 85, 10, Rose);
  } else if (t < 8.9)
    hand(0, 4, 7.3);
  else if (t < 14.06)
    hand(4, 3, 8.9);
  else if (t < 17.7)
    hand(10, 3, 14.06);
  else if (t < 22.6) {
    player(Penguin, 256, 239, 1.28, Point, singing(), .6);
    for (int j = 0; j < 24; j++) {
      float x = 678, y = 69 + j * 20, u = j * .43f + t * 3;
      float w = 110 * sin(u);
      d.seg({x - w, y}, {x + w, y}, 5, j % 2 ? Gold : White, .84);
      d.disc(x - w, y, 10 + 4 * cos(u), Aqua, 2);
      d.disc(x + w, y, 10 - 4 * cos(u), Rose, 2);
    }
  } else if (t < 25.9)
    hand(7, 2, 22.6);
  else if (t < 34.8) {
    float p = sat((t - 25.9f) / 5.45f), q = smooth((t - 31.5f) / 1.33f);
    for (int i = 0; i < 7; i++) {
      float x = 90 + i * 129, y = 550 - i * 33;
      d.box(x, y + 212, 125, 425, 0x427b9a, 5, 4, Ink, 0x1c1740);
      d.box(x, y, 128, 12, Gold, 3);
    }
    float u = 6 * p - 4 * q;
    d.push(95 + 129 * u, 339 - 33 * u - 24 * std::abs(sin(u * Pi)), .89, q * (1 - q) * -2.3f);
    player(Penguin, 0, 0, 1, Cheer, singing(), 1, q > .4);
    d.pop();
  } else if (t < 41.7) {
    int n = frame < 1124 ? 0 : frame < 1137 ? 1 : frame < 1149 ? 2 : frame < 1162 ? 3 : frame < 1176 ? 4 : 5;
    string remain[] = {"14 億", "2187 萬", "34 萬", "5341", "83", "1"};
    int count[] = {30, 24, 18, 12, 6, 1};
    player(Penguin, 263, 204, 1.19, Present, singing(), .6);
    d.box(688, 229, 366, 234, 0x271c43, 23, 5, Gold);
    d.txt(n ? "連中 " + std::to_string(n * 6) + " 次" : "一起猜硬幣", 688, 181, 37, White, 323);
    d.txt("剩 " + remain[n] + " 人", 688, 266, 50, Gold, 324);
    desk();
    for (int i = 0; i < count[n]; i++) {
      float x = n == 5 ? 624 : 87 + rnd(i + 32) * 783,
            y = 486 - std::abs(sin(6 * t + i * 2.3f)) * (n == 5 ? 81 : 113 * rnd(i + 44));
      float w = .09f + .91f * std::abs(sin(t * 7 + i));
      d.push(x, y, n == 5 ? 2.2f : 1, .2 * sin(i + t), 1, w);
      d.disc(0, 0, 28, Gold, 3, Ink);
      d.disc(0, 0, 21, 0xf39723, 3, White);
      d.spark(0, 0, 17, White);
      d.pop();
    }
  } else if (t < 45.17f)
    hand(9, 1, 43.1);
  else if (t < 50.07 || (t >= 58.63 && t < 60.57)) {
    player(Penguin, 303, 221, 1.16, Hold, singing(), .8);
    player(t > 58 ? Kitty : t < 47.2 ? Tu : Whale, 697, 238, 1.09, Wave, false, -1);
    desk();
    for (int j = 0; j < 5; j++)
      d.box(119 + 14 * (j % 2), 514 - 25 * j, 171, 26, j % 2 ? Rose : Aqua, 6, 3);
    d.poly({{269, 443}, {529, 443}, {575, 542}, {255, 542}}, White, 4);
    for (int j = 0; j < 4; j++)
      d.seg({292, 467 + j * 16}, {343 + 163 * std::abs(sin(t + j)), 467 + j * 16}, 3, Ink);
  } else if (t < 57.23) {
    player(Penguin, X, 280, .94, Strings, singing());
    for (int j = 0; j < 9; j++) {
      float a = (j - 4) * .343f + .05f * sin(t * 2), x = X + 393 * sin(a), y = 107 + 293 * (1 - cos(a));
      d.seg({x, y}, {x + 27 * sin(t + j), -12}, 2, Gold);
      card(j, x, y, .77, .57 * a, 1);
    }
    if (t > 53.7)
      card(9, X, 455, 1.12, -.12, (t - 53.7f) * 2.2f);
  } else if (t < 58.63) {
    player(Penguin, X, 211, 1.16, Jump, singing());
    lights(76, Gold, true);
  } else if (t < 65.87) {
    if (t > 63.04)
      for (int j = 0; j < 4; j++) {
        int ids[] = {Whale, Kitty, Bubu, Tu};
        player(ids[j], 105 + 177 * j + (j > 1 ? 207 : 0), 296, .64, Wave, false, j < 2 ? .5 : -.5);
      }
    player(Penguin, X, 202, 1.25, Jump, singing());
    lights(34, Gold, true);
  } else {
    player(Penguin, X, 196, 1.24, Wave, false);
    for (int j = 0; j < 9; j++) {
      float u = sat((t - 65.87f) * .51f), sign = j % 2 ? 1 : -1;
      card(j, X + sign * (130 + 432 * u + 68 * rnd(j)), 412 - 348 * sin(Pi * u) * rnd(j + 78) + 133 * u, .74,
           sign * (j + 4 * u), 1);
    }
  }
}
