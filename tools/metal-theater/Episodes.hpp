// Narrative music films. The browser and this renderer share scene entrances,
// cast blocking and props. Coordinates use the same 1280 x 720 stage as Concerts.
int role(char key) {
  switch (key) {
  case 'F':
    return Feng;
  case 'T':
    return Tu;
  case 'B':
    return Bubu;
  case 'K':
    return Kitty;
  case 'Z':
    return Zhixuan;
  case 'J':
  case 'W':
    return Yuru;
  case 'Y':
    return Zhixuan;
  case 'P':
    return Penguin;
  case 'H':
    return Whale;
  case 'S':
    return Sun;
  case 'D':
    return Dragon;
  default:
    throw std::runtime_error("Unknown cast member");
  }
}
void gardenFlower(Draw &d, float x, float y, float scale, float wind, Color color) {
  d.push(x, y, scale, wind);
  d.seg({0, 0}, {0, 140}, 6, 0x207370);
  d.oval(11, 66, 15, 8, 0x7dd680);
  for (int i = 0; i < 10; i++) {
    d.push(0, 0, 1, i * tau / 10);
    d.oval(0, -18, 8, 17, color, 1.4, 0x923451);
    d.pop();
  }
  d.disc(0, 0, 13, 0x873953, 2);
  d.disc(-3, -4, 4, Gold);
  d.pop();
}
void sceneSet(Show &s, const Scene &p, float drift) {
  auto &d = s.d;
  float t = s.t;
  const auto &bg = p.setting;
  bool night = bg == "night", civic = bg == "civic", garden = bg == "garden", school = bg == "school";
  if (school && s.reunion) {
    // Low sun across the desks. The window and lamps move at different depths.
    d.box(640, 360, 1280, 720, 0x9a4a3f, 0, 0, Ink, 0x2c1c31);
    d.box(778, 254, 883, 379, 0x315359, 6, 16, 0xc88352, 0x1d283b);
    d.box(778, 446, 924, 12, 0xffb870);
    for (int j = 0; j < 6; ++j)
      d.seg({406, 150 + j * 41.f}, {1150, 150 + j * 41.f}, 1, White, .11);
    d.push(drift * .22f, 0);
    d.box(132, 223, 345, 489, 0xab6c90, 0, 0, Ink, 0xffcf88);
    d.disc(98, 242, 55, 0xffe4a4);
    for (int i = 0; i < 14; ++i)
      d.box(i * 26, 406, 30, 111 + 123 * rnd(i + 31), 0x86506a);
    for (int i = 0; i < 4; ++i) d.box(6 + 99 * i, 234, 12, 480, 0x52283b);
    d.box(139, 132, 338, 12, 0x52283b);
    d.box(139, 469, 338, 16, 0xffbf79);
    d.glow(98, 242, 354, 341, 0xffb65e, .72);
    for (int i = 0; i < 4; ++i)
      d.curve({271 + 15.f*i, -50}, {326 + 10.f*i, 210}, {244 + 21.f*i + 10*sin(t), 451}, 24, i%2 ? 0xffd0a4 : 0xffe7bf);
    d.pop();
    for (int i = 0; i < 16; ++i) {
      float x = 80.f*i, y = 5 + 76*std::abs(sin(i*Pi/8));
      d.seg({x, y}, {x+80, 5+76*std::abs(sin((i+1)*Pi/8))}, 3, 0x4a2634);
      d.seg({x, y}, {x, y+13}, 3, 0x4a2634);
      d.glow(x, y+16, 47, 47, 0xffae39, .55f+.14f*sin(t*2+i));
      d.disc(x, y+16, 7, 0xffecb0);
    }
    for (int i = 0; i < 5; ++i) {
      const float x = 84 + 282*i + drift*.55f;
      d.box(x, 569, 238, 142, 0x6d3541, 7, 3, Ink, 0x291929);
      d.box(x, 499, 259, 21, 0xffb46c, 6, 3, Ink, 0x994730);
    }
    return;
  }
  if (bg == "stage" || bg == "studio") {
    s.marquee(bg == "studio" ? 2 : 1);
    for (int i = 0; i < 5; i++) {
      float x = 120 + i * 260, y = 392 + 30 * cos(t + i);
      float dx = 170 * sin(t * .68 + i);
      d.tri({x, -1}, {x + dx - 120, y}, {x + dx + 120, y}, i % 2 ? 0x373368 : 0x502c58);
      d.shapes.back().alpha = .18;
      d.glow(x + dx, y, 170, 62, i % 2 ? Rose : Aqua, .37);
      d.oval(x, 5, 35, 15, White, 4, Gold);
    }
    // Soft pools of light on the theatrical backdrop.
    d.glow(640, 285, 636, 386, 0xed6297, .25);
    s.lights(44);
    return;
  }
  if (garden || night || civic || bg == "city") {
    skyline(d, t, night || civic, drift, garden);
    if (garden) {
      for (int i = -1; i <= 1; i += 2) {
        d.box(640 + 452 * i, 355, 33, 388, 0xffecce, 8, 4, 0xab635e);
        d.box(640 + 452 * i, 174, 65, 32, Gold, 6, 3, 0xac5056);
      }
      d.arc(640, 184, 452, 160, Pi, 2 * Pi, 20, 0xffe4cc, 60);
      for (int i = 0; i <= 32; i++) {
        float a = Pi + i * Pi / 32;
        d.disc(640 + 452 * cos(a), 184 + 160 * sin(a), 15 + 5 * sin(i), i % 2 ? 0xe65869 : 0xffba73, 2,
               White);
      }
      for (int i = 0; i < 34; i++)
        gardenFlower(d, 39 * i + drift * .35, 476 + 24 * sin(i * 4), .6f + rnd(i) * .64f, .15 * sin(t + i),
                     i % 3 ? Gold : 0xffa4b8);
      for (int i = 0; i < 44; i++) {
        float u = fract(rnd(i + 78) + t * .094);
        d.push(1320 * rnd(i) + 57 * sin(u * 7 + i), 650 * u - 50, 1, u * 8 + i);
        d.oval(0, 0, 5, 10, i % 2 ? 0xffbdc4 : White);
        d.pop();
      }
    } else if (s.f.backing.empty()) {
      if (!s.reunion) {
        float x = night ? 987 : 219;
        d.seg({x, 36}, {x, 346}, 6, Aqua);
        for (int j = 0; j < 8; j++) {
          float y = 96 + j * 43, w = 52 + j * 6;
          d.poly({{x - w, y}, {x + w, y}, {x + w - 9, y + 42}, {x - w + 9, y + 42}},
                 j % 2 ? 0x2c798f : 0x326686, 3, 0x98eae1);
          for (int k = -2; k <= 2; k++)
            d.seg({x + 12 * k, y + 6}, {x + 12 * k, y + 34}, 3, night ? Gold : Aqua, .67);
        }
      }
      if (civic) {
        for (int i = -2; i <= 2; i++) {
          float h = i % 2 == 0 ? 266 : 218;
          d.box(640 + i * 154, 500 - h * .5, 150, h, 0xb76653, 4, 4, Gold, 0x613453);
          for (int j = 0; j < 4; j++)
            d.box(640 + i * 154 - 55 + j * 37, 403, 13, 133, White, 6);
        }
        d.box(640, 259, 812, 50, 0x9c4245, 5, 3, Gold);
      }
      for (int i = 0; i < 4; i++) {
        float xx = 1580 * fract(.273 * i + t * .047) - 130;
        d.box(xx, 484, 144, 43, i % 2 ? 0xff6959 : 0xffcc63, 12, 4, Ink);
        d.box(xx, 466, 91, 35, 0x597796, 9, 4, Ink);
        for (float z : {-45.f, 45.f})
          d.disc(xx + z, 505, 12, Ink);
      }
    }
    d.box(640, 622, 1280, 218, garden ? 0xd58171 : 0x575580, 0, 0, Ink, 0x241e43);
    d.box(640, 514, 1280, 6, Gold);
    for (int j = -8; j <= 8; j++)
      d.seg({640 + j * 93, 520}, {640 + j * 160, 720}, 2, White, .18);
    s.lights(28);
    return;
  }
  bool lab = bg == "workshop", desk = bg == "desk";
  Color wall = school ? 0xd49455 : lab ? 0x387882 : desk ? 0x424178 : 0xf49e72;
  d.box(640, 360, 1280, 720, wall, 0, 0, Ink, 0x281a41);
  for (int i = 0; i < 34; i++)
    d.seg({i * 40, 0}, {i * 40, 520}, 3, White, .06);
  if (school) {
    d.box(640, 252, 976, 401, 0x1a615c, 11, 14, 0xdf9e62, 0x143a47);
    for (int j = 0; j < 8; j++) {
      float y = 108 + j * 38;
      d.seg({210, y}, {1070, y}, 1.5, White, .14);
      for (int i = 0; i < 5; i++)
        d.seg({244 + 154 * i, y - 7}, {291 + 154 * i + 38 * rnd(i * j + 38), y - 7}, 3, White, .18);
    }
    d.box(640, 454, 1028, 16, Gold);
    d.box(922, 437, 79, 16, White, 3);
  } else if (lab) {
    for (int i = 0; i < 5; i++) {
      float x = 64 + i * 275, y = 84 + i * 41;
      for (int pass = 0; pass < 2; pass++) {
        float thick = pass ? 22 : 32;
        Color col = pass ? (i % 2 ? 0x75dce3 : 0xe78751) : Ink;
        d.seg({x, -16}, {x, y}, thick, col);
        d.seg({x, y}, {x + 104, y}, thick, col);
        d.seg({x + 104, y}, {x + 104, 516}, thick, col);
      }
      d.box(x + 104, 385, 47, 22, 0x88a9c6, 6, 3);
    }
  } else {
    for (float side : {-1.f, 1.f}) {
      float x = 640 + side * 406 + drift * .4;
      d.box(x, 242, 340, 374, desk ? 0x181745 : 0x4387b9, 18, 10, 0x49334e, desk ? 0xa75c9f : 0xffda93);
      for (int i = -3; i <= 3; i++) {
        float h = 60 + rnd(i + 22) * 125;
        d.box(x + i * 44, 422 - h * .5, 43, h, desk ? 0x312657 : 0x555282);
        for (int j = 0; j < 4; j++)
          d.box(x + i * 44, 397 - 13 * j, 21, 6, Gold);
      }
      d.seg({x, 61}, {x, 424}, 8, 0x7b4652);
      d.seg({x - 163, 218}, {x + 163, 218}, 8, 0x7b4652);
    }
    for (int i = -2; i <= 2; i++) {
      float x = 640 + 75 * i;
      d.box(x, 343, 54, 179 - 14 * abs(i), i % 2 ? 0x8ab4ba : 0xd0796b, 5, 4);
      d.box(x, 315, 38, 13, Gold);
    }
    d.box(640, 438, 414, 21, 0x52344c, 4);
  }
  for (int i = 0; i < 3; i++) {
    float x = 177 + 463 * i;
    d.seg({x, 0}, {x, 60}, 4, Ink);
    d.glow(x, 87, 150, 130, Gold, .57);
    d.disc(x, 69, 26, White);
    d.box(x, 52, 96, 45, 0x252033, 17, 3, Gold);
  }
  s.floor(507, lab ? 0x456170 : 0x9c585b, 0x231d40);
  s.lights(21);
}

void objectOfStory(Show &s, const Scene &p, float x, float y, float z, float turn) {
  auto &d = s.d;
  float t = s.t, b = s.beat, a = sin(b) * 5;
  auto &o = p.prop;
  d.push(x, y, z, turn);
  d.glow(0, 3, 247, 181, Gold, .42);
  d.oval(0, 123, 156, 14, Ink, 0, Ink, 0, .27);
  if (o == "skewers") {
    d.oval(0, 92, 182, 29, White, 6);
    for (int j = -1; j <= 1; j++) {
      d.push(j * 80, 0, 1, j * .26 + .07 * sin(b));
      d.box(0, -8, 14, 238, Gold, 7, 3);
      for (int k = 0; k < 4; k++) {
        float y = k * 42 - 95;
        d.box(0, y, 72, 45, k == 1 ? 0xccf779 : 0xff9841, 13, 5, Ink, k == 1 ? 0x6aaa35 : 0xa42c24);
        d.seg({-20, y - 6}, {0, y - 11}, 6, White);
      }
      d.pop();
    }
  } else if (o == "bike") {
    for (int side : {-1, 1}) {
      d.push(side * 98, 47, 1, t * 3.8);
      d.disc(0, 0, 69, 0x4d497b, 13);
      for (int i = 0; i < 12; i++) d.seg({0, 0}, polar(i * Pi / 6, 62), 3, White);
      d.pop();
    }
    for (int pass : {0, 1}) {
      auto edge = [&](P a, P b) { d.seg(a, b, pass ? 11 : 20, pass ? Rose : Ink); };
      edge({-98, 47}, {-40, -37});
      edge({-40, -37}, {67, -37});
      edge({67, -37}, {0, 47});
      edge({-98, 47}, {0, 47});
      edge({0, 47}, {-53, -72});
      edge({98, 47}, {51, -87});
      edge({51, -87}, {91, -91});
    }
    d.seg({-78, -73}, {-33, -73}, 16, Ink);
    d.disc(0, 47, 15, Gold, 5);
  } else if (o == "rooster") {
    for (int i = -1; i <= 1; i++) d.oval(i * 37, -92 + i * i * 12, 24, 41, Rose, 6);
    d.disc(0, 0, 93, White, 6);
    d.oval(0, 82, 23, 39, Rose, 5);
    for (int x : {-37, 37}) d.disc(x, -8, 11, Ink);
    d.poly({{-30, 23}, {0, 8}, {30, 23}, {0, 55 + 9 * sin(b)}}, Gold, 5);
  } else if (o == "octopus" || o == "squid" || o == "pack") {
    if (o == "pack") {
      d.box(0, 0, 254, 281, Gold, 9, 6);
      d.box(0, -32, 230, 193, White, 14, 4);
      d.txt("魷 魚 絲", 0, 100, 46, Ink, 214, White);
      d.push(0, -23, .6);
    }
    if (o != "octopus") d.poly({{-108, -54}, {0, -158}, {108, -54}}, 0xff885c, 6);
    for (int i = 0; i < 8; ++i) {
      float u = i - 3.5f;
      P start{u * 16, 15}, bend{u * 31, 134}, tip{u * 41, 99 - u * u * 5 + 16 * sin(b + i)};
      d.curve(start, bend, tip, 39, Ink);
      d.curve(start, bend, tip, 30, 0xf85559);
      d.disc(tip.x, tip.y, 7, 0xffad91);
    }
    d.push(0, -20 + a);
    d.oval(0, 0, 105, 94, 0xff7c62, 6, Ink, 0xf53c61);
    for (float side : {-1.f, 1.f}) {
      d.oval(side * 39, -6, 13, 19, Ink);
      d.disc(side * 39 - 3, -14, 5, White);
      d.oval(side * 65, 19, 14, 7, 0xffbe9b);
    }
    d.oval(0, 18, 14, 4 + s.level * 14, Ink);
    d.oval(-42, -64, 20, 8, 0xffccc0);
    d.pop();
    if (o == "pack") d.pop();
  } else if (o == "camera") {
    d.poly({{85, -32}, {155, -65}, {155, 73}, {85, 41}}, Aqua, 7);
    d.glow(163, 0, 90, 143, White, s.level * .8f);
    d.box(-16, 16, 220, 151, 0x675399, 21, 7, Ink, 0x363163);
    for (float x : {-74.f, 33.f}) {
      d.disc(x, -87, 54, White, 6);
      for (int i = 0; i < 5; ++i) {
        float phase = i * tau / 5 + t * 2;
        d.disc(x + 31 * cos(phase), -87 + 31 * sin(phase), 11, Ink);
      }
    }
    d.disc(-87, -21, 11, a > 0 ? Rose : Gold);
    d.tri({-31, -20}, {25, 15}, {-31, 50}, Gold);
  } else if (o == "palette") {
    d.oval(0, 0, 151, 104, White, 7, Ink, 0xffdba9);
    d.oval(65, 28, 25, 18, Ink);
    int i = 0;
    for (Color paint : {Rose, Gold, Aqua, 0x65c875u, 0x925ad0u}) {
      float phase = 2.6f + i++ * .72f;
      d.disc(109 * cos(phase), 71 * sin(phase), 21 + 3 * sin(b + i), paint, 2);
    }
    d.push(0, 23, 1, -.68f + .24f * sin(b * .5f));
    d.box(41, 0, 212, 20, Gold, 10, 4);
    d.oval(-88, 0, 32, 20, Rose, 4);
    d.pop();
  } else if (o == "slate") {
    d.box(0, 33, 286, 168, Ink, 11, 5, White);
    for (int y : {23, 66})
      d.box(0, y, 232, 4, White);
    d.push(-143, -48, 1, -.46f * max(0.f, sin(b * .5f)));
    d.box(143, -18, 286, 36, Ink, 5, 4, White);
    for (int x = 8; x < 275; x += 46)
      d.poly({{x, -3}, {x + 17, -33}, {x + 37, -33}, {x + 20, -3}}, White);
    d.pop();
  } else if (o == "planet") {
    d.glow(0, 0, 214, 214, Aqua, .65f);
    d.oval(0, 0, 109, 109, 0x43b3ef, 6, Ink, 0x4232ab);
    d.oval(-32, -45, 40, 22, Aqua);
    d.oval(41, 29, 36, 25, Aqua);
    d.push(0, 0, 1, -.37f);
    d.arc(0, 0, 171, 48, -.75f, Pi + .75f, 11, Gold, 48);
    d.spark(171 * cos(t * 1.8f), 48 * sin(t * 1.8f), 23, White, t);
    d.pop();
  } else if (o == "suitcase") {
    for (float x : {-52.f, 52.f}) d.disc(x, 103, 13, Ink);
    d.box(0, -91, 64, 64, 0x473042, 5, 8, White);
    d.box(0, 16, 166, 163, 0xf4b46e, 17, 6, Ink, 0x995037);
    for (float x : {-51.f, 51.f}) d.box(x, 16, 13, 159, 0x633542, 3);
    d.box(0, 11, 76, 48, White, 5, 3);
    d.box(0, 0, 72, 22, 0xe6424a);
  } else if (o == "shoes") {
    for (float side : {-1.f, 1.f}) {
      d.push(side * 82, 5, 1, side * (.12f + .03f * sin(b)));
      d.box(0, 2, 118, 137, White, 39, 6);
      d.oval(0, 49, 73, 48, White, 6, Ink, 0xffd299);
      d.oval(0, -59, 58, 24, 0xb17c64, 6);
      for (float u : {-24.f, 24.f}) d.oval(u, -3, 28, 19, Gold, 4);
      d.disc(0, -3, 13, 0xf48b40, 4);
      d.pop();
    }
  } else if (o == "rings") {
    for (float i : {-1.f, 1.f}) {
      d.arc(47 * i, 10 + i * a, 72, 72, 0, tau, 27, 0x9b4731, 48);
      d.arc(47 * i, 6 + i * a, 72, 72, 0, tau, 16, Gold, 48);
      d.arc(47 * i, 4 + i * a, 71, 71, Pi, 1.7 * Pi, 4, White);
    }
    d.poly({{-43, -88}, {-22, -110}, {24, -110}, {43, -88}, {0, -45}}, Aqua, 5);
    d.spark(7, -91, 25 + s.pulse * 18, White, t);
  } else if (o == "balls" || o == "coins") {
    for (int j = 0; j < 5; j++) {
      float px = (j - 2) * 70, py = 25 + 14 * cos(j + b * .6) - 46 * std::abs(sin(t * 2 + j));
      bool coin = o == "coins";
      d.oval(px, py, coin ? 24 + 9 * sin(t * 4 + j) : 36, 36,
             coin    ? Gold
             : j % 2 ? Rose
                     : Aqua,
             5, Ink, coin ? 0xe78929 : 0xf27a54);
      d.txt(coin ? "$" : j == 0 ? "0" : j == 1 ? "5" : j == 2 ? "3" : j == 3 ? "9" : "★", px, py, 30, White);
      d.oval(px - 13, py - 18, 6, 4, White);
    }
    d.box(0, 80, 359, 40, 0xa03748, 16, 6, Ink, Rose);
    for (int i = -4; i <= 4; i++)
      d.disc(i * 37, 80, 7, i % 2 ? Gold : White);
  } else if (o == "portrait23" || o == "rainPortrait") {
    const Color hair = 0xf6f2ff, lilac = 0xc7baec, edge = 0x544570, skin = 0xffdfd9;
    d.box(0, 0, 278, 320, White, 8, 6, Ink);
    d.box(0, -22, 252, 250, 0x204766, 4, 0, Ink, 0x67acaf);
    for (float side : {-1.f, 1.f}) {
      d.push(0, 0, 1, 0, 1, side);
      d.poly({{0, -60}, {64, -56}, {89, 13}, {97, 66}, {115, 96}, {0, 96}}, lilac, 3, edge);
      d.poly({{24, -79}, {60, -99}, {70, -116}, {63, -138}, {81, -118}, {79, -93}, {51, -66}}, hair, 3, edge);
      d.seg({62, -103}, {78, -98}, 4, lilac);
      d.poly({{52, -45}, {104, -64}, {74, -31}, {45, -25}}, skin, 3, edge);
      d.pop();
    }
    d.poly({{-76, 96}, {-61, 61}, {0, 34}, {61, 61}, {76, 96}}, hair, 3, edge);
    d.oval(0, -36, 75, 79, hair, 4, edge);
    d.oval(0, -25, 60, 60, skin, 3, edge);
    for (float side : {-1.f, 1.f}) {
      float x = 26 * side;
      d.oval(x, -25, 11, 15, 0x8263c0, 2, Ink);
      d.disc(x - 3, -30, 4, White);
      d.seg({x - 12, -37}, {x, -41}, 4, Ink);
      d.seg({x, -41}, {x + 12, -37}, 4, Ink);
      d.poly({{3 * side, -83}, {46 * side, -90}, {70 * side, -45}, {62 * side, 32},
              {50 * side, -36}}, hair, 2, lilac);
      d.seg({0, 75}, {25 * side, 52}, 3, edge);
    }
    d.poly({{-39, -82}, {0, -102}, {31, -86}, {4, -43}, {-12, -65}, {-26, -48}}, hair, 2, lilac);
    d.seg({-7, 7}, {7, 7}, 2, 0xa66070);
    d.seg({68, -61}, {68, 3}, 3, edge);
    for (int j = 0; j < 6; j++) d.oval(68 + 8 * cos(j * Pi / 3), -62 + 8 * sin(j * Pi / 3), 6, 6, White, 2, edge);
    d.spark(68, 4, 10, hair);
    d.spark(0, 75, 13, lilac);
    d.txt("5 班 23 號", 0, 129, 31, Ink, 244, White);
    if (o == "rainPortrait") {
      d.push(131, 11, 1, -.21f);
      for (int width : {16, 9}) {
        Color color = width == 16 ? Ink : Gold;
        d.arc(19, -97, 19, 19, Pi, 2 * Pi, width, color);
        d.seg({0, -97}, {0, 132}, width, color);
      }
      d.poly({{0,-66},{-42,-47},{-31,24},{0,116},{31,24},{42,-47}}, 0xf44a91, 5, Ink);
      d.poly({{0,-66},{-17,-43},{0,116},{15,-43}}, 0xffacca, 3, 0xc32a71);
      d.box(0, 12, 68, 17, 0xff80b6, 6, 4, Ink);
      d.disc(10, 12, 4, Gold);
      d.pop();
    }
  } else if (o == "book" || o == "grid") {
    d.box(0, 4, 346, 226, (s.f.id == "yearbook" || s.f.id == "yearbook-talk") ? 0x19665b : 0xad4938, 18, 7);
    for (float side : {-1.f, 1.f}) {
      d.push(side * 3, 0, 1, side * .035 * sin(t * 2));
      d.box(78 * side, -4, 153, 201, White, 9, 2, 0x875d45, 0xffd797);
      for (int i = -3; i <= 3; i++)
        d.box(78 * side, i * 23, 109, 4, 0xd39773, 2);
      d.pop();
    }
    if (o == "grid") {
      BookPage page{};
      for (const auto &next : s.f.pages) {
        if (next.frame > s.frame) break;
        page = next;
      }
      if (page.top) {
        bool city = page.top - page.step == 8;
        for (int i = 0; i < 2; i++) {
          float px = i ? 82 : -82;
          d.txt(city ? (i ? "議會" : "市長") : (i ? "立院" : "總統"), px, -73, 29, White);
          d.box(px, -6, 118, 72, i ? Gold : Aqua, 12, 4);
          d.txt(std::to_string(i ? page.bottom : page.top), px, -6, 51, White);
          if (page.step) d.txt("+" + std::to_string(page.step), px, 64, 32, White);
        }
      } else {
        const char *nums[] = {"5", "12", "18", "23"};
        for (int j = 0; j < 4; j++) {
          float px = j % 2 ? 82 : -82, py = j < 2 ? -50 : 42;
          bool lit = page.mask & (1 << j);
          d.box(px, py, 97, 67, lit ? Gold : 0x357586, 12, 4);
          d.txt(nums[j], px, py, 41, White);
          if (lit) d.spark(px + 44, py - 29, 11 + 4*cos(b), White, t);
        }
      }
    } else {
      for (float sign : {-1.f, 1.f}) {
        d.oval(60 * sign, -17, 17, 23, Ink);
        d.disc(60 * sign + 5, -24, 5, White);
        d.oval(82 * sign, 19, 19, 9, 0xf48e7d);
      }
      d.oval(0, 30, 23, s.singing() ? 10 + 11 * s.level : 5, 0xb64e49, 4);
      d.poly({{98, -102}, {127, -102}, {127, -32}, {112, -48}, {98, -32}}, Rose, 3);
    }
  } else if (o == "letter" || o == "ballot") {
    if (o == "letter") {
      d.box(0, 0, 301, 195, 0xffc990, 14, 6, Ink, 0xff9268);
      d.poly({{-148, -88}, {0, 24}, {148, -88}}, White, 5);
      d.disc(0, 22, 30, 0xc93e47, 4, Ink);
      d.spark(0, 22, 17, Gold, t * .41);
    } else {
      d.box(0, 47, 278, 152, 0x5aaacb, 12, 6, Ink, 0x20659c);
      d.push(0, -126 + 88 * fract(t * .74), 1, .1 * sin(b));
      d.box(0, 0, 146, 99, White, 5, 5);
      d.disc(0, -4, 23, Rose);
      d.disc(0, -4, 15, White);
      d.pop();
      d.box(0, -20, 310, 33, Gold, 8, 5);
      d.txt("投 票", 0, 55, 42);
    }
  } else if (o == "crown" || o == "medal") {
    if (o == "crown") {
      d.poly({{-113, 59}, {-145, -88}, {-62, -20}, {0, -119}, {61, -20}, {145, -88}, {113, 59}}, Gold, 6);
      for (int i = -1; i <= 1; i++)
        d.disc(i * 145, -119 + 31 * abs(i), 15, White, 4);
      d.box(0, 71, 262, 41, Gold, 12, 5);
      d.disc(0, 7, 27, Rose, 5);
    } else {
      for (float i : {-1.f, 1.f})
        d.poly({{0, 26}, {i * 130, -119}, {i * 59, -119}, {0, -58}}, i < 0 ? Rose : 0x347ccd, 4);
      d.disc(0, 31, 95, Gold, 7);
      d.disc(0, 31, 76, 0xe58e2b, 4, White);
      d.txt("1", 0, 26, 105, White);
    }
    d.spark(86, -66, 16 + 14 * s.pulse, White, t);
  } else if (o == "stamp" || o == "fur") {
    d.box(0, 96, 306, 40, 0xcd555d, 12, 5, Ink, 0x963059);
    if (o == "stamp") {
      d.disc(0, -18, 104, White, 7, 0xb33942);
      d.oval(0, 8, 56, 38, Rose);
      for (int j = -1; j <= 1; j++)
        d.disc(j * 46, -55 + 19 * abs(j), 19, Rose);
    } else {
      d.oval(0, -5, 130, 111, 0x63cde4, 5, White, 0x2e82b7, .48);
      d.arc(0, -5, 115, 96, 3.5, 4.52, 8, White);
      for (int j = 0; j < 5; j++) {
        float px = 44 * sin(t * 1.2 + j * 2), py = -62 + 25 * j + 13 * cos(t * 1.8 + j);
        d.curve({px - 29, py + 14}, {px + 21, py + 3 + a}, {px + 26, py - 24}, 6, j % 2 ? Gold : White);
      }
    }
  } else if (o == "pipes" || o == "guitar" || o == "mic") {
    if (o == "pipes") {
      for (int j = 0; j < 5; j++) {
        float h = 120 + 50 * sin(j + 1) + 22 * cos(b + j), px = j * 60 - 120;
        d.box(px, 92 - h / 2, 41, h, 0x7bd7e1, 8, 5, Ink, 0x236a95);
        d.box(px, 92 - h, 57, 28, 0xe0fafa, 6, 4);
        d.disc(px, 75 - h - 72 * fract(t + j * .21), 8, Aqua, 2);
      }
      d.box(0, 98, 335, 42, 0x70c1d7, 16, 5);
    } else if (o == "guitar") {
      d.push(-55, -170, 1.12, -.07 + .08 * sin(b));
      s.guitar();
      d.pop();
    } else {
      d.push(0, -4, 1, .36 + .12 * sin(b));
      d.box(0, 46, 50, 166, 0x433e6d, 17, 5);
      d.disc(0, -53, 66, Gold, 7);
      for (int j = -2; j <= 2; j++)
        d.seg({-49, -53 + 14 * j}, {49, -53 + 14 * j}, 4, 0x9e5e38);
      d.box(0, 10, 88, 24, Rose, 9, 5);
      d.pop();
    }
  } else if (o == "calendar") {
    d.box(0, 4, 316, 247, White, 16, 6);
    d.box(0, -82, 316, 75, 0xb53642, 14, 6);
    for (int i = -3; i <= 3; i++)
      d.box(40 * i, -119, 12, 33, Gold, 6, 4);
    d.txt("2027 年 13 月", 0, -77, 36, White, 280);
    d.oval(0, 40, 80, 68, White, 7, 0xc42636);
    d.txt("32", 0, 40, 82, Ink, 126, White);
    d.txt("日", 111, 64, 34, Ink, 44, White);
  } else if (o == "house" || o == "plan") {
    if (o == "plan") {
      d.box(0, 0, 333, 221, 0x21508e, 12, 6);
      for (int i = -5; i <= 5; i++)
        d.seg({28 * i, -98}, {28 * i, 98}, 2, Aqua, .34);
      for (int j = -3; j <= 3; j++)
        d.seg({-150, 28 * j}, {150, 28 * j}, 2, Aqua, .34);
    }
    d.box(0, 32, 192, 143, o == "plan" ? 0x347eab : White, 6, 5);
    d.poly({{-134, -29}, {0, -119}, {134, -29}}, o == "plan" ? Aqua : Rose, 6);
    d.box(43, 54, 46, 94, 0x814033, 6, 5);
    d.box(-42, 25, 56, 56, Gold, 4, 5);
    d.glow(-42, 25, 83, 80, Gold, .43 + .37 * s.pulse);
  } else if (o == "drink") {
    for (float j : {-1.f, 1.f}) {
      d.push(72 * j, 12, 1, j * (.08 + .09 * sin(t * 2)));
      d.seg({0, -37}, {j * 36, -146}, 14, Rose);
      d.poly({{-61, -80}, {60, -80}, {45, 90}, {-45, 90}}, 0x96d892, 6);
      d.box(0, -82, 146, 29, White, 9, 5);
      d.disc(0, 1, 33, 0xff9849, 4);
      d.disc(0, 1, 15, Ink);
      d.pop();
    }
  } else {
    bool robot = o == "robot", phone = o == "phone";
    float w = phone ? 167 : 316;
    if (robot) {
      d.seg({0, -90}, {0, -140}, 9, Ink);
      d.disc(0, -140, 16, Rose, 4);
    }
    d.box(0, 0, w, phone ? 284 : 218, robot ? 0xa4d0db : 0x554873, 32, 7, Ink, 0x232442);
    d.box(0, 0, w - 29, phone ? 239 : 166, 0x122441, 22, 4, 0xa6daeb);
    if (robot) {
      for (float i : {-1.f, 1.f})
        d.box(59 * i, -20, 38, 43 + a, Aqua, 13);
      d.arc(0, 20, 42, 26, 0, Pi, 7, Aqua);
    } else if (o == "tv" || phone) {
      d.disc(0, 0, 52, Rose);
      d.poly({{-14, -26}, {27, 0}, {-14, 26}}, White);
      if (!phone)
        d.txt("ON AIR", 0, 66, 19, Gold);
    } else {
      for (int j = -6; j <= 6; j++)
        d.box(j * 19, 0, 11, 16 + 102 * s.level * std::abs(sin(b + .45 * j)), j % 2 ? Aqua : Gold, 5);
    }
  }
  d.pop();
}
void Show::yearbookCast() {
  player(Feng, 420, 262, .92f, Hold, false, 1, false, 0);
  objectOfStory(*this, {"room", "F", "book", ""}, 820, 357 + 7 * sin(t * 2), .92f, .036f * sin(t * 2.4f));
}
static void lowerShelf(Show &s, float progress) {
  auto &d = s.d;
  const float u = sat((progress - .12f) * 1.6f);
  const float pull = u * u * (3 - 2 * u);
  const Cast::Reach reach{{660 - 64 * pull, 448 - 36 * pull}, pull};
  d.box(916, 278, 592, 520, 0x432436, 10, 6);
  constexpr Color covers[] = {0xb05742, 0x3b6880, 0x95653d, 0x896074, 0x8b413d};
  for (int row = 0; row < 3; ++row) {
    float base = 191 + 165 * row;
    for (int i = row == 2 ? 4 : 0; i < 14; ++i) {
      float h = 113 + (19 * i + row * 13) % 38, x = 657 + i * 40;
      d.box(x, base - h / 2, 39, h, covers[(row + i) % 5], 5, 3);
      d.box(x, base - h + 18, 31, 4, Gold);
      d.box(x, base - 20, 19, 3, Gold);
    }
    d.box(917, base + 8, 598, 17, 0xb9744f, 4, 3);
  }
  d.push(reach.hand.x, reach.hand.y, 1, .06f + .15f * pull);
  d.box(54, -12, 126, 150, 0x19665b, 6, 5);
  d.box(55, -13, 100, 126, 0x19665b, 3, 2, Gold);
  d.spark(55, -13, 19, Gold);
  d.poly({{12,59},{28,59},{28,89},{20,81},{12,89}}, 0xd43946, 2);
  d.pop();
  s.player(Feng, 410, 143, 1.5f, Hold, s.singing(), 1, false, 0, &reach);
}
void Show::episode() {
  const int idx = int(std::upper_bound(f.panels.begin(), f.panels.end(), frame) - f.panels.begin()) - 1;
  Scene p = f.scenes[chapter];
  if (f.id == "yearbook-talk" && idx == 25) p.prop = "rainPortrait";
  if (f.id == "yearbook-talk" && idx == 32) p.prop = "portrait23";
  if (f.id == "yearbook-talk" && idx == 38) p.prop = "house";
  if (reunion && (idx == 16 || idx == 17)) {
    p.cast = "FW";
    p.prop = idx == 16 ? "shoes" : "suitcase";
    if (idx == 17) p.setting = "night";
  }
  const int n = int(p.cast.size());
  const int first = f.panels[idx];
  const int next = idx + 1 < int(f.panels.size()) ? f.panels[idx + 1] : int(f.length * f.fps);
  const float progress = sat((frame - first) / float(max(1, next - first)));
  age = (frame - first) / float(f.fps);
  const bool title = (f.openingEnd ? frame < f.openingEnd : t < 3.1f) || (f.cards.empty() && t > f.length - 5 && !lyric);
  int angle = title ? 0 : (idx + 2 * chapter) % 5;
  if (n > 2 || p.cast.find('J') != string::npos || (reunion && (idx == 16 || idx == 17)))
    angle = 0;
  const bool portrait = angle == 1 || angle == 3;
  const bool insert = angle == 4;
  float shift = (progress - .5f) * (idx % 2 ? 1 : -1);
  sceneSet(*this, p, shift * 105);
  if (f.id == "yearbook-talk" && idx == 2) return lowerShelf(*this, progress);
  float zoom = 1.005f + (idx % 2 ? 1 - progress : progress) * .061f;
  d.push(X, 335, zoom);
  d.push(-X, -335);
  int speaking = idx % n;
  if (f.id == "engagement") {
    // Hold the same close-up through a pause in the dialogue.
    for (const auto &cue : f.cues) {
      if (cue.a > frame) break;
      if (!cue.who.empty() && p.cast.find(cue.who[0]) != string::npos)
        speaking = int(p.cast.find(cue.who[0]));
    }
  }
  if (f.id == "bubu")
    speaking = int(p.cast.find('B'));
  if (f.id == "prince" || f.id == "plumbing")
    speaking = int(p.cast.find('T'));
  if (f.id == "legend")
    speaking = int(p.cast.find('F'));
  bool left = n == 1 ? angle != 3 : speaking == 0;
  float objectX = n == 1 || portrait ? (left ? 913 : 367) : X;
  float objectY = n > 2 ? 183 : portrait ? 318 : 286;
  float objectSize = n > 2 ? .66f : insert ? 1.37f : n == 2 && !portrait ? .91f : 1.1f;
  if (n == 1 && insert)
    objectX = left ? 785 : 495;
  if (!f.backing.empty()) {
    objectY = n > 2 ? 211 : 350;
    if (n > 2) objectSize = .5f;
  }
  const bool gathering = reunion && (chapter == 0 || chapter == 17) && !portrait;
  if (gathering) player(Kitty, 1174, 319, .78f, Wave, false, -1);
  for (int j = 0; j < n; j++) {
    if (portrait && j != speaking)
      continue;
    int member = role(p.cast[j]);
    if (reunion) {
      if (p.cast[j] == 'Z') member = Sun;
      if (p.cast[j] == 'W') member = Dragon;
      if (p.cast[j] == 'J') member = Whale;
    }
    bool solo = j == speaking;
    float x = n > 2      ? 640 + (j - (n - 1) * .5f) * (n == 3 ? 357 : 278)
              : portrait ? (left ? 343 : 937)
              : n == 1   ? (left ? 310 : 970)
              : j        ? 1001
                         : 279;
    float scale = n > 2        ? (n == 3 ? .96f : .84f)
                  : portrait   ? 2.05f
                  : insert     ? .91f
                  : angle == 2 ? 1.48f
                               : 1.17f;
    float y = n > 2 ? 366 : portrait ? 312 : insert ? 324 : angle == 2 ? 255 : 241;
    if (!f.backing.empty()) {
      scale = n > 2 ? .78f : portrait ? 1.15f : 1.05f;
      y = 568 - scale * 268;
    }
    if (f.id == "engagement") {
      scale = (n > 2 ? .93f : portrait ? 1.38f : insert ? .94f : 1.12f) * (member == Penguin ? .79f : 1.f);
      if (gathering) {
        x = j ? 957 : 249;
        scale = 1.38f;
      }
      y = 581 - scale * 268;
    }
    if (insert)
      x += x < 640 ? -67 : 67;
    Act motion = solo ? Sing : Present;
    if (n > 2)
      motion = solo ? Jump : Wave;
    else if (solo && p.prop == "guitar")
      motion = Guitar;
    else if (solo && p.prop == "book")
      motion = Hold;
    else if (solo && p.prop == "balls")
      motion = Jump;
    else if (solo && angle == 2)
      motion = Point;
    else if (!solo && angle == 4)
      motion = Cheer;
    if (!f.backing.empty() && n > 2) motion = solo ? Sing : Wave;
    if (gathering || (reunion && (idx == 16 || idx == 17))) motion = Hold;
    if (member == Bubu && p.prop == "crown")
      motion = Wave;
    if (!singing() && t > f.length - 3)
      motion = Bow;
    player(member, x + shift * 18, y, scale, motion, solo && singing() && lyric->who != "N" && (f.id != "yearbook-talk" || lyric->who == "F"), x < X ? 1 : -1, false, .7f * j);
  }
  if (frame >= f.openingEnd)
    objectOfStory(*this, p, objectX, objectY + 7 * sin(t * 2), objectSize, .039 * sin(t * 2.1));
  d.pop();
  d.pop();
  if (!f.backing.empty()) {
    if (p.setting == "stage") lights(28, Gold, true);
    return;
  }
  if (reunion) {
    if ((idx >= 12 && idx <= 15) || idx == 17) {
      for (int i = 0; i < 92; ++i) {
        float x = rnd(9*i+4)*1320, y = fmod(rnd(i+38)*758 + t*735, 758.f)-35;
        d.seg({x,y}, {x-6,y+29}, 1.6, 0xcbeaff, .32f);
      }
    }
    if (p.setting == "school" || p.setting == "garden") lights(30, Gold, false);
    return;
  }
  if (frame < f.openingEnd) return;
  if (f.id == "yearbook-talk") return;
  if (!title || lyric) {
    sign(X, 56, p.label, min(780.f, max(365.f, float(p.label.length()) * 13 + 75)),
         f.illustration ? Aqua : Gold, 32);
  } else {
    string name = f.title;
    auto emoji = name.find("🔥");
    if (emoji != string::npos)
      name.resize(emoji);
    finale(name, p.label, 581);
  }
  if (p.prop == "rings" || p.setting == "stage" || p.prop == "medal")
    lights(47, Gold, true);
  if (f.illustration) {
    // Thin gilt corners mark the picture-book edition.
    for (float x : {32.f, 1248.f})
      for (float y : {28.f, 692.f}) {
        d.seg({x, y}, {x + (x < X ? 54 : -54), y}, 4, Gold);
        d.seg({x, y}, {x, y + (y < 360 ? 48 : -48)}, 4, Gold);
      }
  }
}
