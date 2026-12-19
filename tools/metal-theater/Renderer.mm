#import <Metal/Metal.h>
#import <MetalKit/MTKTextureLoader.h>
#import <Foundation/Foundation.h>
#import <CoreText/CoreText.h>
#include "Draw.hpp"
#include <unordered_map>
#include <iostream>
#include <chrono>
#include <cstdio>
void compose(Draw &, const Film &, int);
static NSString *ns(const string &s) {
  return [NSString stringWithUTF8String:s.c_str()];
}
static string str(NSString *s) {
  return s.length ? s.UTF8String : "";
}
static Film readFilm(NSString *path) {
  NSDictionary *d = [NSJSONSerialization JSONObjectWithData:[NSData dataWithContentsOfFile:path]
                                                    options:0
                                                      error:nil];
  if (!d)
    throw std::runtime_error("No catalog");
  Film film{str(d[@"id"]), str(d[@"title"]), [d[@"seconds"] floatValue], [d[@"fps"] intValue],
            [d[@"width"] intValue] == 1440 ? 960 : 1280, [d[@"bpm"] floatValue]};
  film.voiceCredit = str(d[@"voiceCredit"]);
  for (NSArray *l in d[@"cues"]) {
    Cue c{[l[0] intValue], [l[1] intValue], str(l[2])};
    if (l.count > 3) {
      if ([l[3] isKindOfClass:NSArray.class])
        for (NSNumber *mark in l[3])
          c.marks.push_back(mark.intValue);
      else
        c.extra = str(l[3]);
    }
    if (l.count > 4)
      c.who = str(l[4]);
    film.cues.push_back(c);
  }
  for (NSArray *card in d[@"cards"])
    film.cards.push_back({[card[0] intValue], [card[1] intValue], str(card[3]), str(card[2])});
  if (d[@"songCaptions"]) {
    film.endTitle = str(d[@"endTitle"]);
    film.credit = str(d[@"credit"]);
    film.tint = [d[@"tint"] unsignedIntValue];
    for (NSArray *l in d[@"songCaptions"]) {
      Cue c{[l[0] intValue], [l[1] intValue], str(l[2]), str(l[3])};
      for (NSNumber *ms in l[4])
        c.marks.push_back(ms.intValue);
      film.backing.push_back(std::move(c));
    }
  }
  for (NSArray *ch in d[@"chapters"])
    film.chapters.emplace_back([ch[0] floatValue], str(ch[1]));
  if (d[@"panels"]) {
    if (![d[@"pictureMovie"] boolValue])
      for (NSArray *ch in d[@"chapters"])
        film.scenes.push_back({str(ch[3]), str(ch[4]), str(ch[5]), ch.count > 6 ? str(ch[6]) : str(ch[1])});
    for (NSNumber *frame in d[@"panels"])
      film.panels.push_back(frame.intValue);
    film.illustration = [d[@"illustration"] boolValue];
    for (NSString *name in d[@"sheets"])
      film.paintings.push_back("theater/" + film.id + "/" + str(name) + ".webp");
    if (NSDictionary *credits = d[@"credits"]) {
      film.openingEnd = [d[@"openingEnd"] intValue];
      film.welcome = str(d[@"welcomeTitle"]);
      film.continueText = str(d[@"continueText"]);
      film.albumStart = [credits[@"start"] intValue];
      film.albumStep = [credits[@"step"] intValue];
      film.castEnd = [credits[@"castEnd"] intValue];
      for (NSString *line in credits[@"subtitle"]) film.albumSubtitle.push_back(str(line));
      film.albumTitle = str(credits[@"title"]);
      film.writer = str(credits[@"writer"]);
      film.production = str(credits[@"production"]);
      film.castHeading = str(credits[@"castHeading"]);
      film.wideTitle = [credits[@"title"] length] > 6;
      film.castLine = str(credits[@"castLine"]);
      for (NSArray *s in credits[@"images"]) {
        int index = [s[0] intValue];
        if (index < 0 || index >= int(film.paintings.size()) || film.albumStep <= 0)
          throw std::runtime_error("Invalid credits sheet or interval");
        film.album.push_back({index, 0, 0, 1, 1, [s[1] floatValue], [s[2] floatValue],
                              [s[3] floatValue], [s[4] floatValue]});
      }
    }
    if ([d[@"pictureMovie"] boolValue]) {
      for (NSArray *shot in d[@"camera"])
        film.camera.push_back({[shot[0] intValue], [shot[1] floatValue], [shot[2] floatValue],
                               [shot[3] floatValue], [shot[4] floatValue], [shot[5] floatValue],
                               [shot[6] floatValue], [shot[7] floatValue], [shot[8] floatValue]});
      if (film.camera.empty() || film.camera.size() != film.panels.size())
        throw std::runtime_error("Incomplete camera timeline");
    }
  }
  for (NSArray *page in d[@"pages"])
    film.pages.push_back({[page[0] intValue], [page[1] intValue], [page[2] intValue],
                          [page[3] intValue], [page[4] intValue]});
  for (NSArray *event in d[@"details"]) {
    Detail detail{[event[0] floatValue], [event[1] floatValue], [event[2] floatValue]};
    for (NSArray *part in event[3])
      detail.parts.push_back({[part[0] floatValue], [part[1] floatValue], [part[2] floatValue],
                              [part[3] floatValue], [part[4] unsignedIntValue], [part[5] floatValue]});
    film.details.push_back(std::move(detail));
  }
  for (NSArray *s in d[@"shots"])
    film.shots.emplace_back([s[0] floatValue], [s[1] intValue]);
  for (NSNumber *v in d[@"amplitude"])
    film.amplitude.push_back(v.floatValue);
  return film;
}
// Cache outlined CoreText masks. GPU highlights use the actual glyph advances.
struct Atlas : Typography {
  static constexpr int side = 8192;
  id<MTLTexture> tex;
  std::unordered_map<string, GlyphRun> runs;
  int x = 0, y = 0, row = 0;
  Atlas(id<MTLDevice> dev) {
    auto desc = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA8Unorm
                                                                   width:side
                                                                  height:side
                                                               mipmapped:NO];
    desc.storageMode = MTLStorageModeShared;
    desc.usage = MTLTextureUsageShaderRead;
    tex = [dev newTextureWithDescriptor:desc];
    if (!tex)
      throw std::runtime_error("Could not allocate font atlas");
  }
  const GlyphRun &layout(const string &s, int size, bool ja) override {
    string key = std::to_string(size) + (ja ? "J" : "C") + s;
    if (auto it = runs.find(key); it != runs.end())
      return it->second;
    @autoreleasepool {
      auto font = CTFontCreateWithName(ja ? CFSTR("HiraginoSans-W8") : CFSTR("PingFangTC-Semibold"), size * 2,
                                       nullptr);
      NSAttributedString *text = [[NSAttributedString alloc]
          initWithString:ns(s)
              attributes:@{
                (__bridge NSString *)kCTFontAttributeName : (__bridge id)font,
                (__bridge NSString *)kCTForegroundColorFromContextAttributeName : @YES
              }];
      auto line = CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)text);
      CGFloat up, down;
      float w = CTLineGetTypographicBounds(line, &up, &down, nullptr);
      int W = ceil(w) + 32, H = ceil(up + down) + 32;
      if (x + W >= side) {
        x = 0;
        y += row + 2;
        row = 0;
      }
      if (W >= side || y + H >= side)
        throw std::runtime_error("Font atlas full");
      auto cs = CGColorSpaceCreateDeviceRGB();
      auto ctx =
          CGBitmapContextCreate(nullptr, W, H, 8, W * 4, cs,
                                uint32_t(kCGImageAlphaPremultipliedLast) | uint32_t(kCGBitmapByteOrder32Big));
      CGContextSetLineJoin(ctx, kCGLineJoinRound);
      CGContextSetLineWidth(ctx, size * .185);
      CGContextSetRGBStrokeColor(ctx, 0, 0, 0, 1);
      CGContextSetRGBFillColor(ctx, 1, 1, 1, 1);
      for (CGTextDrawingMode mode : {kCGTextStroke, kCGTextFillStroke}) {
        if (mode == kCGTextFillStroke) {
          CGContextSetRGBStrokeColor(ctx, 1, 1, 1, 1);
          CGContextSetLineWidth(ctx, size * .029);
        }
        CGContextSetTextDrawingMode(ctx, mode);
        CGContextSetTextPosition(ctx, (W - w) * .5, 16 + down);
        CTLineDraw(line, ctx);
      }
      [tex replaceRegion:MTLRegionMake2D(x, y, W, H)
             mipmapLevel:0
               withBytes:CGBitmapContextGetData(ctx)
             bytesPerRow:W * 4];
      GlyphRun g{float(x), float(y), float(W), float(H), w * .5f, {}};
      for (NSUInteger j = 0; j <= text.length; ++j)
        g.offsets.push_back((16 + CTLineGetOffsetForStringIndex(line, j, nullptr)) / W);
      x += W + 2;
      row = max(row, H);
      CFRelease(line);
      CFRelease(font);
      CGContextRelease(ctx);
      CGColorSpaceRelease(cs);
      return runs.emplace(key, std::move(g)).first->second;
    }
  }
};
struct Slot {
  id<MTLBuffer> image, instances;
  id<MTLTexture> target;
  id<MTLCommandBuffer> pending;
  void finish() {
    if (!pending)
      return;
    [pending waitUntilCompleted];
    if (pending.error)
      throw std::runtime_error(str(pending.error.localizedDescription));
    if (fwrite(image.contents, 1, image.length, stdout) != image.length)
      throw std::runtime_error("Video pipe failed");
    pending = nil;
  }
};
static int render(int argc, const char **argv) {
  if (argc < 4)
    throw std::runtime_error("renderer catalog.json Stage.metal height [frame ...]");
  Film film = readFilm(@(argv[1]));
  int H = std::stoi(argv[3]), W = H * film.width / 720;
  if ((H != 1080 && H != 720) || W % 16)
    throw std::runtime_error("Choose 1080 or 720 pixels");
  id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
  if (!dev)
    throw std::runtime_error("No Metal GPU");
  NSError *error = nil;
  NSString *src = [NSString stringWithContentsOfFile:@(argv[2]) encoding:NSUTF8StringEncoding error:&error];
  if (!src)
    throw std::runtime_error(str(error.localizedDescription));
  id<MTLLibrary> lib = [dev newLibraryWithSource:src options:nil error:&error];
  if (!lib)
    throw std::runtime_error(str(error.localizedDescription));
  auto pipeline = [MTLRenderPipelineDescriptor new];
  pipeline.vertexFunction = [lib newFunctionWithName:@"project"];
  pipeline.fragmentFunction = [lib newFunctionWithName:@"ink"];
  auto color = pipeline.colorAttachments[0];
  color.pixelFormat = MTLPixelFormatBGRA8Unorm;
  color.blendingEnabled = YES;
  color.sourceRGBBlendFactor = MTLBlendFactorOne;
  color.destinationRGBBlendFactor = MTLBlendFactorOneMinusSourceAlpha;
  color.sourceAlphaBlendFactor = MTLBlendFactorOne;
  color.destinationAlphaBlendFactor = MTLBlendFactorOneMinusSourceAlpha;
  auto state = [dev newRenderPipelineStateWithDescriptor:pipeline error:&error];
  if (!state)
    throw std::runtime_error(str(error.localizedDescription));
  auto queue = [dev newCommandQueue];
  Atlas atlas(dev);
  NSMutableArray<id<MTLTexture>> *pictures = [NSMutableArray array];
  if (!film.paintings.empty()) {
    auto loader = [[MTKTextureLoader alloc] initWithDevice:dev];
    for (const auto &path : film.paintings) {
      auto texture = [loader newTextureWithContentsOfURL:[NSURL fileURLWithPath:ns(path)]
                                                options:@{ MTKTextureLoaderOptionSRGB : @NO }
                                                  error:&error];
      if (!texture)
        throw std::runtime_error(path + ": " + str(error.localizedDescription));
      [pictures addObject:texture];
    }
  }
  Draw d(atlas);
  std::array<Slot, 3> ring{};
  for (auto &s : ring) {
    s.image = [dev newBufferWithLength:W * H * 4 options:MTLResourceStorageModeShared];
    s.instances = [dev newBufferWithLength:sizeof(Shape) * 40000 options:MTLResourceStorageModeShared];
    auto spec = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:color.pixelFormat
                                                                   width:W
                                                                  height:H
                                                               mipmapped:NO];
    spec.storageMode = MTLStorageModeShared;
    spec.usage = MTLTextureUsageRenderTarget;
    s.target = [s.image newTextureWithDescriptor:spec offset:0 bytesPerRow:W * 4];
    if (!s.target || !s.instances)
      throw std::runtime_error("Metal allocation failed");
  }
  const int duration = int(ceil(film.length * film.fps));
  int total = argc > 4 ? argc - 4 : duration;
  for (int a = 4; a < argc; a++) {
    int n = std::stoi(argv[a]);
    if (n < 0 || n >= duration)
      throw std::runtime_error("Frame outside movie duration");
  }
  P size = {float(film.width), 720};
  auto start = std::chrono::steady_clock::now();
  std::cerr << str(dev.name) << " / " << film.title << " / " << W << " x " << H << " / " << total
            << " frames\n";
  for (int i = 0; i < total; i++)
    @autoreleasepool {
      auto &s = ring[i % 3];
      s.finish();
      d.shapes.clear();
      int frame = argc > 4 ? std::stoi(argv[4 + i]) : i;
      compose(d, film, frame);
      if (!d.stack.empty() || d.shapes.size() * sizeof(Shape) > s.instances.length)
        throw std::runtime_error("Invalid draw list");
      memcpy(s.instances.contents, d.shapes.data(), d.shapes.size() * sizeof(Shape));
      auto pass = [MTLRenderPassDescriptor renderPassDescriptor];
      pass.colorAttachments[0].texture = s.target;
      pass.colorAttachments[0].loadAction = MTLLoadActionClear;
      pass.colorAttachments[0].clearColor = MTLClearColorMake(.04, .02, .09, 1);
      pass.colorAttachments[0].storeAction = MTLStoreActionStore;
      s.pending = [queue commandBuffer];
      auto e = [s.pending renderCommandEncoderWithDescriptor:pass];
      [e setRenderPipelineState:state];
      [e setVertexBytes:&size length:sizeof(size) atIndex:0];
      [e setVertexBuffer:s.instances offset:0 atIndex:1];
      [e setFragmentBuffer:s.instances offset:0 atIndex:1];
      [e setFragmentTexture:atlas.tex atIndex:0];
      [e setFragmentTexture:pictures.count ? pictures[d.paintingIndex] : atlas.tex atIndex:1];
      [e setFragmentTexture:pictures.count ? pictures[d.secondPaintingIndex] : atlas.tex atIndex:2];
      [e drawPrimitives:MTLPrimitiveTypeTriangleStrip
            vertexStart:0
            vertexCount:4
          instanceCount:d.shapes.size()];
      [e endEncoding];
      [s.pending commit];
      if ((i + 1) % 600 == 0 || i == total - 1)
        std::cerr << i + 1 << "/" << total << "   "
                  << std::chrono::duration<double>(std::chrono::steady_clock::now() - start).count()
                  << " s\n";
    }
  for (int i = 0; i < 3; i++)
    ring[(total + i) % 3].finish();
  return 0;
}
int main(int argc, const char **argv) {
  @autoreleasepool {
    try {
      return render(argc, argv);
    } catch (const std::exception &x) {
      std::cerr << x.what() << "\n";
      return 1;
    }
  }
}
