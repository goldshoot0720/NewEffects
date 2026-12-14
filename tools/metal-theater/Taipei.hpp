void Show::taipei() {
  int place = chapter;
  bool sunset = oneOf(place, {4, 5, 6, 8, 9, 11}), rural = oneOf(place, {2, 3, 6, 8, 10});
  float pan = 36 * sin(local * .41f);
  skyline(d, t, sunset, pan * 3, rural);
  auto tree = [&](float x, float y, float z, bool autumn) {
    d.push(x, y, z, .02 * sin(t * 2 + x));
    d.seg({0, 0}, {0, -123}, 26, 0x743f39);
    for (int j = -1; j <= 1; j++) {
      d.seg({0, -67}, {j * 42, -119}, 12, 0x743f39);
      d.oval(j * 42, -118 - 42 * (j == 0), 61, 67, autumn ? 0xffc23f : 0x88c264, 3, 0x384952,
             autumn ? 0xcc4538 : 0x21756e);
      for (int k = 0; k < 5; k++)
        d.oval(j * 42 + 32 * cos(k * 3.f), -139 - 42 * (j == 0) + 24 * sin(k * 3.f), 7, 5,
               autumn ? Gold : 0xadde64);
    }
    d.pop();
  };
  auto tower = [&](float x, float y, float scale) {
    d.push(x, y, scale);
    d.seg({0, -378}, {0, -465}, 6, Ink);
    d.disc(0, -460, 5, 0xff486b);
    d.glow(0, -460, 28, 28, Rose, .8);
    d.box(0, -367, 42, 77, 0x2ea4a3, 2, 4);
    for (int i = 0; i < 8; i++) {
      d.push(0, -62 - i * 38);
      d.poly({{-43, -42}, {43, -42}, {34, 0}, {-34, 0}}, 0x218e98, 3, 0x243855);
      d.poly({{-41, -39}, {0, -39}, {0, -1}, {-32, -1}}, 0x70c9c4);
      for (int j = -3; j <= 3; j++)
        d.seg({j * 11, -37}, {j * 9, -3}, 2, 0x21465e);
      d.seg({-44, -40}, {44, -40}, 5, 0xadead8);
      d.disc(0, -17, 4, Gold);
      d.pop();
    }
    d.poly({{-34, -68}, {34, -68}, {71, 0}, {-71, 0}}, 0x318399, 4, Ink);
    d.txt("101", 0, -34, 27);
    d.pop();
  };
  auto roof = [&](float x, float y, float scale, Color tile) {
    d.push(x, y, scale);
    d.poly({{-228, 12}, {-164, -18}, {0, -110}, {164, -18}, {228, 12}, {178, 29}, {-178, 29}}, tile, 5);
    for (int i = -7; i <= 7; i++)
      d.seg({i * 7, -82}, {i * 26, 12}, 3.5, mix(tile, White, .32));
    d.curve({-247, -11}, {0, 59}, {247, -11}, 12, Ink, 32);
    d.curve({-249, -15}, {0, 55}, {249, -15}, 6, Gold, 32);
    d.pop();
  };
  auto hall = [&](float x, float y, float z) {
    d.push(x, y, z);
    for (int s : {-1, 1}) {
      d.box(s * 163, -102, 146, 202, 0xf0d69d, 4, 5, Ink, 0xa46a50);
      for (int a = 0; a < 4; a++)
        for (int j = 0; j < 8; j++)
          d.box(s * (111 + 35 * a), -29 - 21 * j, 19, 12, 0x2d526d, 1);
    }
    d.box(0, -119, 187, 237, 0xffe0b6, 2, 4);
    for (int i = -3; i <= 3; i++)
      d.box(24 * i, -89, 16, 156, 0x5c575e, 1);
    d.txt("臺北市政府", 0, -199, 26, White, 173);
    d.seg({0, -236}, {0, -322}, 4, Ink);
    d.poly({{1, -321}, {58, -308 + 4 * sin(t * 4)}, {1, -292}}, Rose);
    d.pop();
  };
  if (!place) {
    tower(855 + pan, 495, .96);
  }
  if (place == 1 || place == 11) {
    hall(861 + pan, 469, 1.07);
    tower(1180 + pan, 444, .76);
  }
  if (place == 2 || place == 7 || place == 9) {
    d.push(889 + pan, 438, place == 2 ? .91f : 1.f);
    d.box(0, -96, 347, 195, place == 9 ? 0xdb3f29 : White, 8, 4);
    for (int s = -2; s <= 2; s++)
      d.box(s * 64, -68, 40, 123, place == 9 ? Ink : 0x415675, 14, 4);
    for (int j = 0; j < 6; j++)
      d.box(0, 3 + j * 7, 312 + j * 17, 8, 0xffe4c1, 1, 1);
    if (place == 2) {
      d.box(0, -202, 244, 99, White, 3, 4);
      roof(0, -247, .73, 0x1e5467);
    }
    roof(0, -186, .96, place == 9 ? 0x9c3034 : 0x24538a);
    if (place == 9) {
      roof(0, -223, .66, 0x9c342d);
      lantern(d, -139, -93, .72, t);
      lantern(d, 139, -93, .72, t);
    }
    d.pop();
  }
  if (place == 3) {
    tree(1118, 478, 1.52, false);
    tree(654, 467, 1.26, false);
    d.push(909, 334 + 6 * sin(beat * .5f));
    d.oval(0, 105, 96, 100, White, 5);
    for (float a : {-1.f, 1.f})
      d.disc(a * 71, -59, 35, Ink);
    d.oval(0, 0, 105, 86, White, 6);
    for (float a : {-1.f, 1.f}) {
      d.oval(a * 41, 2, 25, 31, Ink);
      d.disc(a * 37, -3, 8, White);
      d.seg({a * 71, 104}, {a * 118, 67 + 18 * sin(t * 3)}, 37, Ink);
    }
    d.oval(0, 29, 16, 10, Ink);
    d.curve({-15, 44}, {0, 59}, {15, 44}, 4, Ink);
    d.pop();
  }
  if (place == 4) {
    d.push(902 + pan, 278);
    for (float s : {-1.f, 1.f})
      d.seg({s * 113, 220}, {0, 0}, 19, Gold);
    d.arc(0, 0, 195, 195, 0, tau, 9, White, 80);
    d.arc(0, 0, 173, 173, 0, tau, 6, Rose, 80);
    for (int j = 0; j < 12; j++) {
      P p = polar(j * tau / 12 + t * .28f, 195);
      d.seg({0, 0}, p, 4, Gold);
      d.glow(p.x, p.y, 65, 65, Aqua);
      d.box(p.x, p.y + 14, 45, 53, j % 2 ? Rose : Aqua, 12, 4);
      d.box(p.x, p.y + 6, 32, 21, 0x48548f, 4);
    }
    d.disc(0, 0, 27, Gold, 4);
    d.spark(0, 0, 21, White, t);
    d.pop();
  }
  if (place == 5 || place == 8 || place == 9) {
    for (int i = 0; i < 8; i++) {
      float x = i * 181 - 26 + pan, y = place == 8 ? 269 + 105 * sin(i * .93f) : 364;
      if (place == 9 && x > 605 && x < 1187)
        continue;
      d.box(x, y + 87, 181, 196, 0x623148, 2, 5);
      for (int j = -2; j <= 2; j++) {
        d.box(x + 33 * j, y + 80, 24, 69, Gold, 4, 3);
        d.box(x + 33 * j, y, 34, 46, j % 2 ? White : Rose, 7, 2);
      }
      if (place == 8)
        roof(x, y - 19, .47, 0xa13c2f);
    }
    if (place == 5) {
      for (int i = 0; i < 5; i++) {
        d.box(755 + 107 * i, 247, 84, 175, i % 2 ? 0x274579 : 0xac283e, 15, 6, i % 2 ? Aqua : Gold);
        string words[] = {"夜市", "豆花", "雞排", "茶飲", "甜點"};
        d.txt(words[i].substr(0, 3), 755 + 107 * i, 208, 40);
        d.txt(words[i].substr(3), 755 + 107 * i, 283, 40);
      }
    }
    for (int i = 0; i < 12; i++)
      lantern(d, 45 + 110 * i, 62 + 17 * sin(i + t), .64, t + i);
  }
  if (place == 6) {
    for (int r = 0; r < 2; r++) {
      d.seg({-80, 107 + 130 * r}, {1390, 223 + 130 * r}, 7, Ink);
      for (int j = 0; j < 4; j++) {
        float x = 1560 * fract(j * .25f + t * (r ? -.063f : .051f)) - 115;
        d.push(x, 114 + x * .079f + r * 130, .9, .045 * sin(t * 2 + j));
        d.seg({0, 0}, {0, 50}, 6, Ink);
        d.box(0, 86, 124, 97, j % 2 ? Rose : 0x239baa, 24, 5);
        d.box(0, 76, 104, 46, 0x225073, 12, 4);
        d.seg({0, 52}, {0, 99}, 4, White);
        d.pop();
      }
    }
  }
  if (place == 10) {
    d.box(884, 357, 405, 173, 0xb04b38, 4, 6);
    for (int i = -2; i <= 2; i++)
      d.box(884 + 76 * i, 335, 59, 69, 0xffdc91, 3, 5);
    roof(884, 255, 1.14, 0x334858);
    d.oval(843, 536, 555, 136, 0x56bfc1, 17, 0x4b5557, 0x259592);
    for (int i = 0; i < 37; i++)
      d.glow(687 + rnd(i + 77) * 551 + 32 * sin(t + i), 498 - 274 * fract(rnd(i) + t * .16), 115, 153, White,
             .47);
  } else {
    d.box(X, 609, W, 247, 0xeea46e, 0, 0, Ink, 0x6c3e55);
    for (int i = -12; i < 13; i++)
      d.seg({640 + i * 58, 486}, {640 + i * 120, 720}, 2, Ink, .24);
    for (int i = 0; i < 6; i++)
      d.seg({0, 492 + 47 * i}, {W, 492 + 47 * i}, 2, Ink, .22);
  }
  if (oneOf(place, {0, 1, 2, 3, 6, 7, 10, 11})) {
    tree(25 + pan, 513, 1.71, place == 2);
    tree(1271 + pan, 506, 1.36, place == 2);
  }
  if (place == 2)
    lights(35, Gold, true);
  if (sunset)
    lights(34, Gold);
  float scale = (cut % 2 == 0 ? 1.18f : 1.61f) + v * .11f;
  if (oneOf(cue, {2, 8, 12, 19, 26, 30})) {
    player(Tu, 868, 263, 1.17, Sing, singing(), -1);
    scale = 1.25;
  }
  player(Hood, 353 + pan, 224 + 20 * std::abs(sin(local * .9f)), scale, Guitar, singing(), .36);
  if (local < 3.65f)
    sign(900, place == 5 ? 453 : 85, f.chapters[place].second, 386, Aqua, 31);
  if (t < 7.95f || t > 169.4f)
    finale(f.title, "", 598);
}
