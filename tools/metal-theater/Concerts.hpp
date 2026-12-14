void Show::duet(bool third) {
  marquee(third ? 0 : 1);
  const bool host = !third && t < 18.95f;
  float zoom = .94f + .09f * smooth(cut % 2 ? v : 1 - v);
  if (host) {
    if (t > 12.9f) {
      player(Feng, 680, 218, 1.2, Sing, false, .83);
      player(Zhixuan, 986, 237, 1.13, Sing, false, -1);
      player(Tu, 279, 222, 1.34, Point, singing(), .8);
    } else {
      player(Tu, 795 - 33 * sin(t), 235, cut == 1 ? 2.05f : 1.55f * zoom, Sing, singing(), -.45);
      sign(332, 234, "主持　塗哥", 322);
      d.txt("昭和歌謠秀", 332, 320, 49, White, 355);
    }
    return;
  }
  if (!third && t >= 94.37f && t < 110.55f) {
    const string names[] = {"思敏", "玉如", "宛庭", "佩琳", "佳芬", "雅婷", "怡君",
                            "婉婷", "佳穎", "雅雯", "詩涵", "欣怡", "佩珊", "偉傑"};
    for (int i = 0; i < 14; i++) {
      float x = 150 + 155 * ((i / 2) % 2) + sin(t + i) * 11;
      bool hot = cue >= 21 && i / 4 == cue - 21;
      d.push(i % 2 ? W - x : x, 94 + 70 * (i / 2) + cos(t * 2 + i) * 15, hot ? 1.16 : 1, .1 * sin(t + i));
      d.box(0, 0, 140, 58, hot ? Gold : White, 9, 4);
      d.txt(names[i], 0, 0, 33, Ink, 110, hot ? Gold : White);
      d.pop();
    }
    player(Feng, X, 240, 1.95 * zoom, Sing, singing(), .1);
    return;
  }
  if (!third && t >= 132.61f && t < 136.46f) {
    for (int i = 0; i < 4; i++) {
      float x = 184 + 304 * i;
      d.box(x, 303, 264, 441, i % 2 ? 0x494e93 : 0xad4263, 120, 5, Gold, Ink);
      player(Zhixuan, x, 209 + 18 * sin(t + i), .86, i % 2 ? Jump : Sing, singing(), i < 2 ? 1 : -1, false,
             i);
      d.txt(std::to_string(i + 1), x, 478, 34, Gold);
    }
    return;
  }
  bool female = third ? (lyric && lyric->who == "F")
                      : oneOf(cue, {6, 8, 9, 11, 14, 15, 16, 18, 19, 20, 26, 27, 28, 30, 31, 32});
  bool intro = third && t < 22.94f, closing = third ? t > 199.1 : t > 145.2;
  bool breakTime = third && chapter == 5;
  bool tight = third ? oneOf(k, {4, 6, 8, 9, 10, 11, 20, 22, 23, 24, 25, 27, 29})
                     : oneOf(cue, {6, 7, 9, 10, 14, 16, 18, 20, 25, 26, 30, 32}) && cut % 2 == 0;
  if (!third && oneOf(cue, {11, 19})) {
    player(Yuru, 378, 220, 1.35, Wave, false, 1);
    player(Zhixuan, 865, 235, 1.63, Point, singing(), -1, true);
    sign(378, 102, "玉如", 185, Aqua);
  } else if (tight && !intro && !closing && !breakTime) {
    int id = female ? Zhixuan : Feng;
    float x = 640 + (female ? 1 : -1) * (141 + 23 * cos(t * 1.4f));
    float z = (female ? 2.08f : 2.27f) * zoom;
    player(id, x, 276, z, cut % 2 ? Point : Sing, singing(), female ? -1 : 1, female && k % 3 == 2);
    float a = female ? 305 : 982;
    for (int i = 0; i < 4; i++)
      d.spark(a + 83 * sin(t * .8f + i * 2), 220 + 61 * i, 26 + 8 * sin(t + i), i % 2 ? Gold : White,
              .3 * sin(beat * .25));
    if (!third && oneOf(cue, {14, 16, 18, 20, 25, 26, 30}))
      sign(a, 285, cue == 25 ? "諺蓉？" : "芷萱！", 234);
  } else {
    bool wide = third ? oneOf(k, {0, 3, 15, 16, 17, 18, 19, 31}) : cut % 3 == 0;
    float s = (wide ? 1.18f : 1.82f) * zoom;
    float y = wide ? 199 : 236;
    float gap = (wide ? 207 : 240) + 27 * sin(t * .73f);
    if (breakTime) {
      if (k == 18 || k == 17) {
        d.push(640, 292, 1.15, .07f * sin(beat * .5f));
        for (int j = 0; j < 3; j++) {
          Color metal = j == 0 ? Ink : j == 1 ? 0xf5a738 : 0xffeb8b;
          float r = j == 0 ? 52 : j == 1 ? 44 : 14;
          d.curve({-65, -125}, {-22, -132}, {-31, 75}, r, metal, 15);
          d.curve({-31, 75}, {-8, 172}, {68, 12}, r, metal, 16);
        }
        d.poly({{47, 35}, {33, -51}, {132, -21}, {80, 51}}, 0xffbf54, 5);
        d.push(82, -34, 1, .30);
        d.oval(0, 0, 58, 19, 0x783b25, 6, Gold);
        d.pop();
        d.seg({-97, -124}, {-69, -124}, 20, Ink);
        for (int i = 0; i < 5; i++)
          d.disc(-44, -75 + i * 31, 10, White, 3);
        d.pop();
      }
      d.box(X, 421, 754, 54, 0x26213c, 10, 4, Gold);
      for (int i = 0; i < 28; i++) {
        float x = 276 + i * 27;
        d.box(x, 421 + 5 * sin(beat + i), 25, 46, White, 4, 2);
        if (i % 7 != 2 && i % 7 != 6)
          d.box(x + 14, 411, 15, 27, Ink, 3);
      }
      gap = 300 + sin(t) * 40;
      s = 1.16;
      y = 211;
    }
    bool bow = third ? k == 31 : t > 147;
    bool sorry = third && k == 28;
    Act male = bow || sorry ? Bow : breakTime ? Guitar : k == 15 ? Jump : Sing;
    Act woman = bow ? Bow : breakTime || k == 15 ? Jump : oneOf(k, {13, 21, 26, 28}) ? Point : Sing;
    player(Feng, X - gap, y, s, male, singing() && !female, .88);
    player(Zhixuan, X + gap, y + 17, s * .94, woman, singing() && female, -.9,
           sorry || k == 13 || (!third && cue == 32), 1.2);
    if (third && oneOf(k, {20, 21}) && t > 111 && t < 126) {
      d.push(640, 468, 1, .03 * sin(beat));
      d.box(0, -51, 64, 45, Ink, 10, 5, Gold);
      d.box(0, 0, 167, 101, 0xbf6134, 12, 6, Ink, 0x7d332d);
      for (int i : {-1, 1}) {
        d.box(i * 51, 0, 12, 92, 0xffd386, 3);
        d.disc(i * 51, 0, 5, Ink);
      }
      d.pop();
    }
    if ((third && t > 11 && t < 18) || (!third && t > 19 && t < 22)) {
      sign(X - gap, 492, "鋒兄", 197);
      sign(X + gap, 492, "芷萱", 197, Aqua);
    }
  }
  if (third && t < 10.5)
    finale(f.title, "３年目の浮気", 537, smooth((10.5 - t) * 2));
  if (third && (k == 17 || k == 19 || k == 15))
    lights(55, Gold, true);
  if (closing) {
    lights(72, Gold, true);
    if (!third || t > 208.7)
      finale(f.title, third ? "かなえ先生   ×   犬山たまき" : "鋒兄   ×   芷萱", 534);
  }
}
void Show::gemini() {
  marquee(2);
  const int ids[] = {Penguin, Whale, Zhixuan, Sun, Dragon, Yuru, Feng, Kitty, Bubu, Tu};
  bool quiz = (k >= 10 && k <= 13) || (k >= 28 && k <= 31);
  if (k == 50 || k == 38 || k == 14 || t < .88f) {
    for (int j = 0; j < 5; j++)
      player(ids[j + 5], 148 + j * 246, 117, .69f, j % 2 ? Cheer : Sing, singing(), j < 3 ? .6 : -.6, false,
             j * .6f);
    d.box(640, 313, 1240, 38, 0x182052, 14, 4, Aqua);
    d.box(640, 315, 1200, 6, Rose, 2);
    int front[] = {Whale, Sun, Penguin, Dragon, Zhixuan};
    for (int j = 0; j < 5; j++)
      player(front[j], 148 + j * 246, j == 2 ? 401 : 414, j == 2 ? .93 : .76, j % 2 ? Sing : Jump, singing(),
             j < 3 ? .5 : -.5, false, j * .9);
    lights(58, Gold, true);
    if (k == 50 || t < .8f)
      finale(f.title, "", 624);
  } else if (k == 51) {
    for (int j = 0; j < 4; j++)
      player(ids[(j + 2) % 10], 175 + 303 * j, 263, 1.05f + (.15f * (j % 2)), Hold, false, j < 2 ? 1 : -1,
             true);
    d.box(640, 376, 147, 240, Ink, 19, 5, White);
    d.box(640, 376, 126, 210, 0xaaccff, 13, 0, Ink, 0x3843bc);
    d.spark(640, 372, 48 + 6 * pulse, Aqua, t);
    finale(t > 147.18f ? "到底誰出現幻覺？" : "新模型呢？", "", 602);
  } else if (quiz || oneOf(k, {4,  6,  7,  8,  15, 17, 18, 19, 20, 21, 24, 25,
                               26, 27, 35, 36, 37, 43, 44, 45, 46, 47, 48, 49})) {
    const string q[] = {"Opus 屠榜？",   "發得太慢？", "流口水？",       "美國大豆包？",
                        "Gemini 笨蛋？", "Fable？",    "Astra 不存在？", "要走了？"};
    const string a[] = {"假的！", "錯的！", "編的！", "逗我呢！", "錯的！", "假的！", "對的！", "好的！"};
    int ix = k >= 28 ? k - 24 : k - 10;
    string question, answer;
    Color hi = Aqua;
    if (quiz) {
      question = q[ix];
      answer = a[ix];
      hi = ix == 6 ? Aqua : Rose;
    } else
      switch (k) {
      case 4:
        question = "學歷查詢中";
        answer = age > .99 ? "•••" : "•";
        break;
      case 6:
        question = "新旗艦";
        answer = "再等半年";
        break;
      case 7:
        question = "Flash";
        answer = "每月上新";
        break;
      case 8:
      case 18:
      case 35:
      case 43:
        question = k == 8 ? "Argon" : k == 43 ? "Carbon" : "排行榜";
        answer = "No. 1";
        hi = Gold;
        break;
      case 15:
      case 17:
        question = "檢測結果";
        answer = "產生幻覺";
        hi = Rose;
        break;
      case 24:
      case 26:
        question = "算力出租中";
        answer = std::to_string(int(level * 78 + 21)) + " %";
        break;
      case 25:
        question = "克勞德";
        answer = "欠了好多億";
        break;
      case 27:
        question = "最後一名？";
        answer = "不可能";
        break;
      case 44:
      case 45:
      case 46:
      case 47:
      case 48:
        question = "新模型倒數";
        answer = k == 44   ? "這星期"
                 : k == 45 ? "這個月"
                 : k == 46 ? "這世紀"
                 : k == 47 ? "哪一天？"
                           : "？？？";
        break;
      case 49:
        question = "語言模型";
        answer = "無法幫助你";
        break;
      default:
        question = "新模型";
        answer = k == 20 ? "推送" : "快來了";
      }
    d.push(865, 292, 1 + .018f * pulse, .022f * sin(beat * .25f));
    d.box(6, 11, 585, 373, 0x0c0d27, 39, 6, Ink);
    d.box(0, 0, 585, 373, 0x35235c, 39, 7, hi, 0x0f1843);
    for (int j = 0; j < 3; j++)
      d.disc(-244 + j * 23, -151, 7, j == 1 ? Gold : j == 0 ? Rose : Aqua);
    d.txt(question, 0, -70, 48, White, 510);
    d.push(0, 35, .83f + .17f * smooth(age * 5) + .06f * pulse);
    d.txt(quiz && v < .46f ? "？" : answer, 0, 0, 79, hi, 530);
    d.pop();
    d.box(0, 130, 480, 10, 0x7e66a7, 5);
    d.box(-240 + 240 * v, 130, 480 * v, 10, hi, 5);
    d.pop();
    int lead = quiz ? ids[(ix + 1) % 10] : k == 49 ? Penguin : k == 4 ? Feng : ids[k % 10];
    player(lead, 294, 243, 1.46, Point, singing(), .62, quiz && ix != 6);
  } else {
    bool trio = oneOf(k, {0, 1, 2, 3, 22, 40, 41, 42});
    if (trio) {
      player(ids[1 + (cut + 2) % 9], 245, 251, 1.08, Cheer, singing(), .8);
      player(ids[1 + (cut + 6) % 9], 1032, 249, 1.08, Jump, singing(), -.8);
      player(Penguin, X + 18 * sin(t * 4), 239, 1.57 + .08 * v, Jump, singing(), 0, k == 22);
    } else {
      int left = ids[(cut + 3) % 10], right = ids[(cut + 7) % 10];
      player(left, 369, 237, 1.32 + .18 * v, cut % 2 ? Point : Jump, singing(), 1);
      player(right, 913, 249, 1.52 - .13 * v, Sing, singing(), -1);
    }
    if (chapter == 7)
      for (int j = 0; j < 11; j++)
        d.spark(55 + j * 117, 75 + 18 * sin(t * 4 + j), 16, Aqua, t);
  }
}
